#ifndef UNICODE
#define UNICODE
#endif
#ifndef _UNICODE
#define _UNICODE
#endif
#define NOMINMAX
#define WIN32_LEAN_AND_MEAN

#include <windows.h>
#include <windowsx.h>
#include <commctrl.h>
#include <dwmapi.h>
#include <d2d1.h>
#include <d2d1helper.h>
#include <dwrite.h>
#include <shellapi.h>
#include <shlobj.h>
#include <shlwapi.h>
#include <objbase.h>

#include <algorithm>
#include <cstdio>
#include <cwctype>
#include <filesystem>
#include <fstream>
#include <string>
#include <vector>

#pragma comment(lib, "user32.lib")
#pragma comment(lib, "gdi32.lib")
#pragma comment(lib, "dwmapi.lib")
#pragma comment(lib, "d2d1.lib")
#pragma comment(lib, "dwrite.lib")
#pragma comment(lib, "shell32.lib")
#pragma comment(lib, "shlwapi.lib")
#pragma comment(lib, "ole32.lib")
#pragma comment(lib, "advapi32.lib")

// Windows 11 DWM attributes (safe fallbacks for older SDK headers)
#ifndef DWMWA_USE_IMMERSIVE_DARK_MODE
#define DWMWA_USE_IMMERSIVE_DARK_MODE 20
#endif
#ifndef DWMWA_WINDOW_CORNER_PREFERENCE
#define DWMWA_WINDOW_CORNER_PREFERENCE 33
#endif
#ifndef DWMWA_BORDER_COLOR
#define DWMWA_BORDER_COLOR 34
#endif
#ifndef DWMWA_SYSTEMBACKDROP_TYPE
#define DWMWA_SYSTEMBACKDROP_TYPE 38
#endif
#ifndef DWMWCP_ROUND
#define DWMWCP_ROUND 2
#endif
#ifndef DWMSBT_TRANSIENTWINDOW
#define DWMSBT_TRANSIENTWINDOW 3
#endif

namespace fs = std::filesystem;

namespace {

constexpr UINT WM_TRAYICON = WM_APP + 101;
constexpr UINT ID_TRAY_OPEN_START = 1001;
constexpr UINT ID_TRAY_TOGGLE_NATIVE_BAR = 1002;
constexpr UINT ID_TRAY_TOGGLE_ALIGN = 1003;
constexpr UINT ID_TRAY_TOGGLE_AUTOSTART = 1004;
constexpr UINT ID_TRAY_EXIT = 1005;
constexpr UINT ID_HOTKEY_START = 2001;
constexpr UINT ID_HOTKEY_PANIC = 2002;
constexpr UINT ID_CLOCK_TIMER = 3001;
constexpr UINT ID_SEARCH_EDIT = 4001;

struct AppEntry {
    std::wstring name;
    std::wstring target;
    std::wstring args;
    std::wstring category;
    bool pinned = false;
    HWND runningHwnd = nullptr;
};

struct ShellConfig {
    bool hideStockTaskbar = false; // Safe by default: never hides explorer taskbar unless user toggles it
    bool centerTaskbar = true;
    bool floatingDock = true;
    int taskbarOpacityPct = 88;
};

struct AppState {
    HINSTANCE hInst = nullptr;
    HWND hwndTaskbar = nullptr;
    HWND hwndStartMenu = nullptr;
    HWND hwndSearchEdit = nullptr;
    NOTIFYICONDATAW nid{};
    HFONT hSearchFont = nullptr;
    HBRUSH hSearchBrush = nullptr;

    ID2D1Factory* d2dFactory = nullptr;
    IDWriteFactory* dwriteFactory = nullptr;

    ID2D1HwndRenderTarget* rtTaskbar = nullptr;
    ID2D1HwndRenderTarget* rtStart = nullptr;

    IDWriteTextFormat* fmtUi = nullptr;
    IDWriteTextFormat* fmtUiBold = nullptr;
    IDWriteTextFormat* fmtTitle = nullptr;
    IDWriteTextFormat* fmtSmall = nullptr;
    IDWriteTextFormat* fmtClock = nullptr;

    ShellConfig config{};
    bool startMenuOpen = false;
    int hoveredTaskIdx = -1;
    int hoveredStartIdx = -1;
    int hoveredPowerIdx = -1;
    bool hoveredStartBtn = false;
    bool hoveredSearchBtn = false;
    bool stockTaskbarHiddenByUs = false;
    bool startMenuModeSearch = false;

    std::wstring searchQuery;
    std::vector<AppEntry> pinnedApps;
    std::vector<AppEntry> discoveredApps;
    std::vector<AppEntry> filteredApps;
    std::vector<AppEntry> runningWindows;

    std::vector<D2D1_RECT_F> taskbarItemRects;
    D2D1_RECT_F rectStartBtn{};
    D2D1_RECT_F rectSearchBtn{};
    std::vector<D2D1_RECT_F> startItemRects;
    std::vector<D2D1_RECT_F> powerItemRects;
};

AppState g;

template <typename T>
void SafeRelease(T*& ptr) {
    if (ptr) {
        ptr->Release();
        ptr = nullptr;
    }
}

std::wstring GetConfigPath() {
    wchar_t localAppData[MAX_PATH]{};
    if (SUCCEEDED(SHGetFolderPathW(nullptr, CSIDL_LOCAL_APPDATA, nullptr, 0, localAppData))) {
        fs::path dir = fs::path(localAppData) / L"NocturneShell";
        std::error_code ec;
        fs::create_directories(dir, ec);
        return (dir / L"config.ini").wstring();
    }
    return L"nocturne.ini";
}

void LoadConfig() {
    std::wstring path = GetConfigPath();
    g.config.hideStockTaskbar = GetPrivateProfileIntW(L"Shell", L"HideStockTaskbar", 0, path.c_str()) != 0;
    g.config.centerTaskbar = GetPrivateProfileIntW(L"Shell", L"CenterTaskbar", 1, path.c_str()) != 0;
    g.config.floatingDock = GetPrivateProfileIntW(L"Shell", L"FloatingDock", 1, path.c_str()) != 0;
    g.config.taskbarOpacityPct = std::clamp<int>(
        GetPrivateProfileIntW(L"Shell", L"OpacityPct", 88, path.c_str()), 65, 98);
}

void SaveConfig() {
    std::wstring path = GetConfigPath();
    WritePrivateProfileStringW(L"Shell", L"HideStockTaskbar", g.config.hideStockTaskbar ? L"1" : L"0", path.c_str());
    WritePrivateProfileStringW(L"Shell", L"CenterTaskbar", g.config.centerTaskbar ? L"1" : L"0", path.c_str());
    WritePrivateProfileStringW(L"Shell", L"FloatingDock", g.config.floatingDock ? L"1" : L"0", path.c_str());
    std::wstring op = std::to_wstring(g.config.taskbarOpacityPct);
    WritePrivateProfileStringW(L"Shell", L"OpacityPct", op.c_str(), path.c_str());
}

// Non-destructive taskbar visibility helper: ALWAYS reversible and restored on exit/panic.
void SetStockTaskbarVisible(bool visible) {
    HWND hTray = FindWindowW(L"Shell_TrayWnd", nullptr);
    if (hTray) {
        ShowWindow(hTray, visible ? SW_SHOW : SW_HIDE);
        g.stockTaskbarHiddenByUs = !visible;
    }
}

void RestoreSystemSafety() {
    if (g.stockTaskbarHiddenByUs) {
        SetStockTaskbarVisible(true);
    }
}

LONG WINAPI CrashSafetyFilter(EXCEPTION_POINTERS*) {
    RestoreSystemSafety();
    return EXCEPTION_EXECUTE_HANDLER;
}

bool IsAutostartEnabled() {
    HKEY hKey = nullptr;
    if (RegOpenKeyExW(HKEY_CURRENT_USER, L"Software\\Microsoft\\Windows\\CurrentVersion\\Run", 0, KEY_READ, &hKey) != ERROR_SUCCESS) {
        return false;
    }
    DWORD type = 0;
    DWORD size = 0;
    LONG res = RegQueryValueExW(hKey, L"NocturneShell", nullptr, &type, nullptr, &size);
    RegCloseKey(hKey);
    return res == ERROR_SUCCESS;
}

void ToggleAutostart() {
    HKEY hKey = nullptr;
    if (RegOpenKeyExW(HKEY_CURRENT_USER, L"Software\\Microsoft\\Windows\\CurrentVersion\\Run", 0, KEY_WRITE, &hKey) != ERROR_SUCCESS) {
        return;
    }
    if (IsAutostartEnabled()) {
        RegDeleteValueW(hKey, L"NocturneShell");
    } else {
        wchar_t exePath[MAX_PATH]{};
        GetModuleFileNameW(nullptr, exePath, MAX_PATH);
        std::wstring cmd = L"\"" + std::wstring(exePath) + L"\"";
        RegSetValueExW(hKey, L"NocturneShell", 0, REG_SZ,
            reinterpret_cast<const BYTE*>(cmd.c_str()),
            static_cast<DWORD>((cmd.size() + 1) * sizeof(wchar_t)));
    }
    RegCloseKey(hKey);
}

void EnableWindows11DarkGlass(HWND hwnd) {
    BOOL dark = TRUE;
    DwmSetWindowAttribute(hwnd, DWMWA_USE_IMMERSIVE_DARK_MODE, &dark, sizeof(dark));

    DWORD corner = DWMWCP_ROUND;
    DwmSetWindowAttribute(hwnd, DWMWA_WINDOW_CORNER_PREFERENCE, &corner, sizeof(corner));

    DWORD backdrop = DWMSBT_TRANSIENTWINDOW;
    DwmSetWindowAttribute(hwnd, DWMWA_SYSTEMBACKDROP_TYPE, &backdrop, sizeof(backdrop));

    COLORREF border = RGB(46, 52, 66);
    DwmSetWindowAttribute(hwnd, DWMWA_BORDER_COLOR, &border, sizeof(border));

    MARGINS margins = {-1, -1, -1, -1};
    DwmExtendFrameIntoClientArea(hwnd, &margins);
}

std::wstring ToLower(std::wstring s) {
    std::transform(s.begin(), s.end(), s.begin(), [](wchar_t c) { return static_cast<wchar_t>(std::towlower(c)); });
    return s;
}

void LaunchApp(const AppEntry& app) {
    if (app.runningHwnd && IsWindow(app.runningHwnd)) {
        if (IsIconic(app.runningHwnd)) {
            ShowWindow(app.runningHwnd, SW_RESTORE);
        }
        SetForegroundWindow(app.runningHwnd);
        return;
    }
    if (!app.target.empty()) {
        ShellExecuteW(nullptr, L"open", app.target.c_str(),
            app.args.empty() ? nullptr : app.args.c_str(), nullptr, SW_SHOWNORMAL);
    }
}

void BuildPinnedApps() {
    g.pinnedApps = {
        {L"File Explorer", L"explorer.exe", L"", L"System", true},
        {L"Terminal", L"wt.exe", L"", L"Developer", true},
        {L"Edge", L"msedge.exe", L"", L"Browser", true},
        {L"Settings", L"ms-settings:", L"", L"System", true},
        {L"Notepad", L"notepad.exe", L"", L"Productivity", true},
        {L"Task Manager", L"taskmgr.exe", L"", L"System", true},
        {L"Calculator", L"calc.exe", L"", L"Utilities", true},
        {L"Snipping Tool", L"ms-screenclip:", L"", L"Utilities", true},
    };
}

void ScanStartMenuFolder(const fs::path& root, std::vector<AppEntry>& out) {
    std::error_code ec;
    if (!fs::exists(root, ec)) return;
    for (auto it = fs::recursive_directory_iterator(root, fs::directory_options::skip_permission_denied, ec);
         it != fs::recursive_directory_iterator(); it.increment(ec)) {
        if (ec) continue;
        if (!it->is_regular_file(ec)) continue;
        fs::path p = it->path();
        std::wstring ext = ToLower(p.extension().wstring());
        if (ext == L".lnk" || ext == L".url") {
            std::wstring name = p.stem().wstring();
            std::wstring lname = ToLower(name);
            if (lname.find(L"uninstall") != std::wstring::npos ||
                lname.find(L"help") != std::wstring::npos ||
                lname.find(L"readme") != std::wstring::npos) {
                continue;
            }
            AppEntry e;
            e.name = name;
            e.target = p.wstring();
            e.category = L"Installed";
            out.push_back(std::move(e));
            if (out.size() >= 120) break;
        }
    }
}

void DiscoverStartMenuApps() {
    g.discoveredApps = g.pinnedApps;
    wchar_t commonStart[MAX_PATH]{};
    wchar_t userStart[MAX_PATH]{};
    if (SUCCEEDED(SHGetFolderPathW(nullptr, CSIDL_COMMON_PROGRAMS, nullptr, 0, commonStart))) {
        ScanStartMenuFolder(commonStart, g.discoveredApps);
    }
    if (SUCCEEDED(SHGetFolderPathW(nullptr, CSIDL_PROGRAMS, nullptr, 0, userStart))) {
        ScanStartMenuFolder(userStart, g.discoveredApps);
    }
    std::sort(g.discoveredApps.begin() + g.pinnedApps.size(), g.discoveredApps.end(),
        [](const AppEntry& a, const AppEntry& b) { return ToLower(a.name) < ToLower(b.name); });
    g.filteredApps = g.discoveredApps;
}

BOOL CALLBACK EnumWindowsProc(HWND hwnd, LPARAM lParam) {
    auto* list = reinterpret_cast<std::vector<AppEntry>*>(lParam);
    if (!IsWindowVisible(hwnd)) return TRUE;
    if (hwnd == g.hwndTaskbar || hwnd == g.hwndStartMenu) return TRUE;
    LONG_PTR exStyle = GetWindowLongPtrW(hwnd, GWL_EXSTYLE);
    if (exStyle & WS_EX_TOOLWINDOW) return TRUE;
    if (GetWindow(hwnd, GW_OWNER) != nullptr) return TRUE;

    int len = GetWindowTextLengthW(hwnd);
    if (len <= 0) return TRUE;
    std::wstring title(static_cast<size_t>(len) + 1, L'\0');
    GetWindowTextW(hwnd, title.data(), len + 1);
    title.resize(static_cast<size_t>(len));
    if (title == L"Program Manager" || title == L"Windows Input Experience") return TRUE;

    AppEntry entry;
    entry.name = title.size() > 18 ? title.substr(0, 17) + L"…" : title;
    entry.runningHwnd = hwnd;
    list->push_back(std::move(entry));
    return list->size() < 6;
}

void RefreshRunningWindows() {
    g.runningWindows.clear();
    EnumWindows(EnumWindowsProc, reinterpret_cast<LPARAM>(&g.runningWindows));
}

void ApplySearchFilter() {
    if (g.searchQuery.empty()) {
        g.filteredApps = g.discoveredApps;
        return;
    }
    std::wstring q = ToLower(g.searchQuery);
    g.filteredApps.clear();
    for (const auto& app : g.discoveredApps) {
        if (ToLower(app.name).find(q) != std::wstring::npos) {
            g.filteredApps.push_back(app);
        }
        if (g.filteredApps.size() >= 12) break;
    }
}

void PositionTaskbar() {
    RECT wa{};
    SystemParametersInfoW(SPI_GETWORKAREA, 0, &wa, 0);
    int screenW = GetSystemMetrics(SM_CXSCREEN);
    int screenH = GetSystemMetrics(SM_CYSCREEN);

    int barH = 54;
    int marginBottom = g.config.floatingDock ? 12 : 0;
    int barW = g.config.floatingDock
        ? std::clamp(static_cast<int>(screenW * 0.62), 680, 1080)
        : screenW;

    int x = g.config.floatingDock ? (screenW - barW) / 2 : 0;
    int y = (g.config.hideStockTaskbar ? screenH : wa.bottom) - barH - marginBottom;

    SetWindowPos(g.hwndTaskbar, HWND_TOPMOST, x, y, barW, barH,
        SWP_NOACTIVATE | SWP_SHOWWINDOW);
}

void PositionStartMenu() {
    RECT tb{};
    GetWindowRect(g.hwndTaskbar, &tb);
    int w = 620;
    int h = 540;
    int x = g.config.centerTaskbar
        ? tb.left + ((tb.right - tb.left) - w) / 2
        : tb.left;
    int screenW = GetSystemMetrics(SM_CXSCREEN);
    x = std::clamp(x, 12, screenW - w - 12);
    int y = tb.top - h - 10;
    if (y < 12) y = 12;

    SetWindowPos(g.hwndStartMenu, HWND_TOPMOST, x, y, w, h, SWP_NOACTIVATE);
}

void ToggleStartMenu(bool open, bool focusSearch = false) {
    g.startMenuOpen = open;
    g.startMenuModeSearch = focusSearch;
    if (open) {
        g.searchQuery.clear();
        if (g.hwndSearchEdit) {
            SetWindowTextW(g.hwndSearchEdit, L"");
        }
        ApplySearchFilter();
        PositionStartMenu();
        ShowWindow(g.hwndStartMenu, SW_SHOW);
        SetForegroundWindow(g.hwndStartMenu);
        if (g.hwndSearchEdit) {
            SetFocus(g.hwndSearchEdit);
        }
        InvalidateRect(g.hwndStartMenu, nullptr, FALSE);
    } else {
        ShowWindow(g.hwndStartMenu, SW_HIDE);
    }
    InvalidateRect(g.hwndTaskbar, nullptr, FALSE);
}

HRESULT EnsureD2DResources() {
    HRESULT hr = S_OK;
    if (!g.d2dFactory) {
        hr = D2D1CreateFactory(D2D1_FACTORY_TYPE_SINGLE_THREADED, &g.d2dFactory);
        if (FAILED(hr)) return hr;
    }
    if (!g.dwriteFactory) {
        hr = DWriteCreateFactory(DWRITE_FACTORY_TYPE_SHARED, __uuidof(IDWriteFactory),
            reinterpret_cast<IUnknown**>(&g.dwriteFactory));
        if (FAILED(hr)) return hr;
    }
    if (!g.fmtUi) {
        g.dwriteFactory->CreateTextFormat(L"Segoe UI Variable Text", nullptr,
            DWRITE_FONT_WEIGHT_NORMAL, DWRITE_FONT_STYLE_NORMAL, DWRITE_FONT_STRETCH_NORMAL,
            13.0f, L"en-us", &g.fmtUi);
        if (!g.fmtUi) {
            g.dwriteFactory->CreateTextFormat(L"Segoe UI", nullptr,
                DWRITE_FONT_WEIGHT_NORMAL, DWRITE_FONT_STYLE_NORMAL, DWRITE_FONT_STRETCH_NORMAL,
                13.0f, L"en-us", &g.fmtUi);
        }
    }
    if (!g.fmtUiBold) {
        g.dwriteFactory->CreateTextFormat(L"Segoe UI Variable Display", nullptr,
            DWRITE_FONT_WEIGHT_SEMI_BOLD, DWRITE_FONT_STYLE_NORMAL, DWRITE_FONT_STRETCH_NORMAL,
            13.5f, L"en-us", &g.fmtUiBold);
        if (!g.fmtUiBold) {
            g.dwriteFactory->CreateTextFormat(L"Segoe UI", nullptr,
                DWRITE_FONT_WEIGHT_SEMI_BOLD, DWRITE_FONT_STYLE_NORMAL, DWRITE_FONT_STRETCH_NORMAL,
                13.5f, L"en-us", &g.fmtUiBold);
        }
    }
    if (!g.fmtTitle) {
        g.dwriteFactory->CreateTextFormat(L"Segoe UI", nullptr,
            DWRITE_FONT_WEIGHT_SEMI_BOLD, DWRITE_FONT_STYLE_NORMAL, DWRITE_FONT_STRETCH_NORMAL,
            15.0f, L"en-us", &g.fmtTitle);
    }
    if (!g.fmtSmall) {
        g.dwriteFactory->CreateTextFormat(L"Segoe UI", nullptr,
            DWRITE_FONT_WEIGHT_NORMAL, DWRITE_FONT_STYLE_NORMAL, DWRITE_FONT_STRETCH_NORMAL,
            11.5f, L"en-us", &g.fmtSmall);
    }
    if (!g.fmtClock) {
        g.dwriteFactory->CreateTextFormat(L"Consolas", nullptr,
            DWRITE_FONT_WEIGHT_MEDIUM, DWRITE_FONT_STYLE_NORMAL, DWRITE_FONT_STRETCH_NORMAL,
            12.5f, L"en-us", &g.fmtClock);
        if (g.fmtClock) {
            g.fmtClock->SetTextAlignment(DWRITE_TEXT_ALIGNMENT_TRAILING);
        }
    }
    return S_OK;
}

void RenderTaskbar() {
    if (FAILED(EnsureD2DResources())) return;

    RECT rc{};
    GetClientRect(g.hwndTaskbar, &rc);
    D2D1_SIZE_U size = D2D1::SizeU(static_cast<UINT32>(rc.right - rc.left), static_cast<UINT32>(rc.bottom - rc.top));
    if (size.width == 0 || size.height == 0) return;

    if (!g.rtTaskbar) {
        D2D1_RENDER_TARGET_PROPERTIES props = D2D1::RenderTargetProperties(
            D2D1_RENDER_TARGET_TYPE_DEFAULT,
            D2D1::PixelFormat(DXGI_FORMAT_UNKNOWN, D2D1_ALPHA_MODE_PREMULTIPLIED));
        g.d2dFactory->CreateHwndRenderTarget(props, D2D1::HwndRenderTargetProperties(g.hwndTaskbar, size), &g.rtTaskbar);
    } else {
        g.rtTaskbar->Resize(size);
    }
    if (!g.rtTaskbar) return;

    float w = static_cast<float>(size.width);
    float h = static_cast<float>(size.height);
    float alpha = static_cast<float>(g.config.taskbarOpacityPct) / 100.0f;

    g.rtTaskbar->BeginDraw();
    g.rtTaskbar->Clear(D2D1::ColorF(0.055f, 0.063f, 0.086f, alpha));

    ID2D1SolidColorBrush* brBorder = nullptr;
    ID2D1SolidColorBrush* brSurface = nullptr;
    ID2D1SolidColorBrush* brHover = nullptr;
    ID2D1SolidColorBrush* brAccent = nullptr;
    ID2D1SolidColorBrush* brText = nullptr;
    ID2D1SolidColorBrush* brMuted = nullptr;

    g.rtTaskbar->CreateSolidColorBrush(D2D1::ColorF(1.0f, 1.0f, 1.0f, 0.10f), &brBorder);
    g.rtTaskbar->CreateSolidColorBrush(D2D1::ColorF(1.0f, 1.0f, 1.0f, 0.06f), &brSurface);
    g.rtTaskbar->CreateSolidColorBrush(D2D1::ColorF(1.0f, 1.0f, 1.0f, 0.13f), &brHover);
    g.rtTaskbar->CreateSolidColorBrush(D2D1::ColorF(0.45f, 0.65f, 0.96f, 0.95f), &brAccent);
    g.rtTaskbar->CreateSolidColorBrush(D2D1::ColorF(0.95f, 0.96f, 0.98f, 0.98f), &brText);
    g.rtTaskbar->CreateSolidColorBrush(D2D1::ColorF(0.62f, 0.66f, 0.74f, 0.95f), &brMuted);

    // Subtle 1px top/outer hairline
    g.rtTaskbar->DrawRectangle(D2D1::RectF(0.5f, 0.5f, w - 0.5f, h - 0.5f), brBorder, 1.0f);

    // Combine pinned quick apps (first 5) + active running windows (up to 3)
    std::vector<AppEntry> barItems;
    for (size_t i = 0; i < std::min<size_t>(5, g.pinnedApps.size()); ++i) {
        barItems.push_back(g.pinnedApps[i]);
    }
    for (const auto& rw : g.runningWindows) {
        if (barItems.size() >= 8) break;
        barItems.push_back(rw);
    }

    const float btnSize = 38.0f;
    const float gap = 6.0f;
    const float searchW = 148.0f;
    float totalDockW = btnSize + gap + searchW + gap + static_cast<float>(barItems.size()) * (btnSize + gap);

    float startX = g.config.centerTaskbar ? std::max(14.0f, (w - totalDockW - 90.0f) * 0.5f) : 14.0f;
    float topY = (h - btnSize) * 0.5f;

    // Start button
    g.rectStartBtn = D2D1::RectF(startX, topY, startX + btnSize, topY + btnSize);
    if (g.startMenuOpen || g.hoveredStartBtn) {
        g.rtTaskbar->FillRoundedRectangle(D2D1::RoundedRect(g.rectStartBtn, 8.0f, 8.0f), brHover);
    }
    // 4-pane dark geometric Windows glyph
    float cx = startX + btnSize * 0.5f;
    float cy = topY + btnSize * 0.5f;
    float sq = 6.5f;
    float sg = 2.0f;
    ID2D1SolidColorBrush* startGlyphBrush = g.startMenuOpen ? brAccent : brText;
    g.rtTaskbar->FillRoundedRectangle(D2D1::RoundedRect(D2D1::RectF(cx - sq - sg * 0.5f, cy - sq - sg * 0.5f, cx - sg * 0.5f, cy - sg * 0.5f), 1.2f, 1.2f), startGlyphBrush);
    g.rtTaskbar->FillRoundedRectangle(D2D1::RoundedRect(D2D1::RectF(cx + sg * 0.5f, cy - sq - sg * 0.5f, cx + sq + sg * 0.5f, cy - sg * 0.5f), 1.2f, 1.2f), startGlyphBrush);
    g.rtTaskbar->FillRoundedRectangle(D2D1::RoundedRect(D2D1::RectF(cx - sq - sg * 0.5f, cy + sg * 0.5f, cx - sg * 0.5f, cy + sq + sg * 0.5f), 1.2f, 1.2f), startGlyphBrush);
    g.rtTaskbar->FillRoundedRectangle(D2D1::RoundedRect(D2D1::RectF(cx + sg * 0.5f, cy + sg * 0.5f, cx + sq + sg * 0.5f, cy + sq + sg * 0.5f), 1.2f, 1.2f), startGlyphBrush);

    // Search trigger pill
    float sx = startX + btnSize + gap;
    g.rectSearchBtn = D2D1::RectF(sx, topY + 2.0f, sx + searchW, topY + btnSize - 2.0f);
    g.rtTaskbar->FillRoundedRectangle(D2D1::RoundedRect(g.rectSearchBtn, 8.0f, 8.0f),
        g.hoveredSearchBtn ? brHover : brSurface);
    g.rtTaskbar->DrawRoundedRectangle(D2D1::RoundedRect(g.rectSearchBtn, 8.0f, 8.0f), brBorder, 1.0f);
    // Magnifier icon
    g.rtTaskbar->DrawEllipse(D2D1::Ellipse(D2D1::Point2F(sx + 16.0f, topY + btnSize * 0.5f - 1.0f), 4.5f, 4.5f), brMuted, 1.4f);
    g.rtTaskbar->DrawLine(D2D1::Point2F(sx + 19.5f, topY + btnSize * 0.5f + 2.5f), D2D1::Point2F(sx + 23.0f, topY + btnSize * 0.5f + 6.0f), brMuted, 1.4f);
    if (g.fmtSmall) {
        D2D1_RECT_F tr = D2D1::RectF(sx + 28.0f, topY + 10.0f, sx + searchW - 8.0f, topY + btnSize - 6.0f);
        g.rtTaskbar->DrawTextW(L"Search apps", 11, g.fmtSmall, tr, brMuted);
    }

    // App items
    g.taskbarItemRects.clear();
    float ix = sx + searchW + gap;
    for (size_t i = 0; i < barItems.size(); ++i) {
        D2D1_RECT_F r = D2D1::RectF(ix, topY, ix + btnSize, topY + btnSize);
        g.taskbarItemRects.push_back(r);

        bool hovered = (static_cast<int>(i) == g.hoveredTaskIdx);
        bool isRunning = (barItems[i].runningHwnd != nullptr);
        if (hovered) {
            g.rtTaskbar->FillRoundedRectangle(D2D1::RoundedRect(r, 8.0f, 8.0f), brHover);
        } else if (isRunning) {
            g.rtTaskbar->FillRoundedRectangle(D2D1::RoundedRect(r, 8.0f, 8.0f), brSurface);
        }

        // Crisp monogram badge inside app tile
        D2D1_RECT_F inner = D2D1::RectF(r.left + 8.0f, r.top + 8.0f, r.right - 8.0f, r.bottom - 8.0f);
        g.rtTaskbar->FillRoundedRectangle(D2D1::RoundedRect(inner, 5.0f, 5.0f), brSurface);
        g.rtTaskbar->DrawRoundedRectangle(D2D1::RoundedRect(inner, 5.0f, 5.0f), brBorder, 0.8f);

        std::wstring mono = barItems[i].name.substr(0, 1);
        if (g.fmtUiBold) {
            g.fmtUiBold->SetTextAlignment(DWRITE_TEXT_ALIGNMENT_CENTER);
            D2D1_RECT_F mr = D2D1::RectF(inner.left, inner.top + 2.5f, inner.right, inner.bottom);
            g.rtTaskbar->DrawTextW(mono.c_str(), static_cast<UINT32>(mono.size()), g.fmtUiBold, mr, brText);
            g.fmtUiBold->SetTextAlignment(DWRITE_TEXT_ALIGNMENT_LEADING);
        }

        if (isRunning) {
            D2D1_RECT_F pill = D2D1::RectF(r.left + 12.0f, r.bottom - 4.0f, r.right - 12.0f, r.bottom - 1.5f);
            g.rtTaskbar->FillRoundedRectangle(D2D1::RoundedRect(pill, 1.2f, 1.2f), brAccent);
        }

        ix += btnSize + gap;
    }

    // System tray clock (right aligned, tabular Consolas)
    SYSTEMTIME st{};
    GetLocalTime(&st);
    wchar_t timeBuf[32]{};
    wchar_t dateBuf[32]{};
    swprintf_s(timeBuf, L"%02d:%02d", st.wHour, st.wMinute);
    swprintf_s(dateBuf, L"%02d/%02d/%04d", st.wMonth, st.wDay, st.wYear);

    if (g.fmtClock) {
        D2D1_RECT_F timeRect = D2D1::RectF(w - 110.0f, 10.0f, w - 16.0f, 28.0f);
        D2D1_RECT_F dateRect = D2D1::RectF(w - 110.0f, 27.0f, w - 16.0f, 44.0f);
        g.rtTaskbar->DrawTextW(timeBuf, static_cast<UINT32>(wcslen(timeBuf)), g.fmtClock, timeRect, brText);
        g.rtTaskbar->DrawTextW(dateBuf, static_cast<UINT32>(wcslen(dateBuf)), g.fmtClock, dateRect, brMuted);
    }

    HRESULT hr = g.rtTaskbar->EndDraw();
    if (hr == D2DERR_RECREATE_TARGET) {
        SafeRelease(g.rtTaskbar);
    }

    SafeRelease(brBorder);
    SafeRelease(brSurface);
    SafeRelease(brHover);
    SafeRelease(brAccent);
    SafeRelease(brText);
    SafeRelease(brMuted);
}

void RenderStartMenu() {
    if (!g.startMenuOpen || FAILED(EnsureD2DResources())) return;

    RECT rc{};
    GetClientRect(g.hwndStartMenu, &rc);
    D2D1_SIZE_U size = D2D1::SizeU(static_cast<UINT32>(rc.right - rc.left), static_cast<UINT32>(rc.bottom - rc.top));
    if (size.width == 0 || size.height == 0) return;

    if (!g.rtStart) {
        D2D1_RENDER_TARGET_PROPERTIES props = D2D1::RenderTargetProperties(
            D2D1_RENDER_TARGET_TYPE_DEFAULT,
            D2D1::PixelFormat(DXGI_FORMAT_UNKNOWN, D2D1_ALPHA_MODE_PREMULTIPLIED));
        g.d2dFactory->CreateHwndRenderTarget(props, D2D1::HwndRenderTargetProperties(g.hwndStartMenu, size), &g.rtStart);
    } else {
        g.rtStart->Resize(size);
    }
    if (!g.rtStart) return;

    float w = static_cast<float>(size.width);
    float h = static_cast<float>(size.height);

    g.rtStart->BeginDraw();
    g.rtStart->Clear(D2D1::ColorF(0.062f, 0.070f, 0.095f, 0.94f));

    ID2D1SolidColorBrush* brBorder = nullptr;
    ID2D1SolidColorBrush* brCard = nullptr;
    ID2D1SolidColorBrush* brHover = nullptr;
    ID2D1SolidColorBrush* brText = nullptr;
    ID2D1SolidColorBrush* brMuted = nullptr;
    ID2D1SolidColorBrush* brAccent = nullptr;

    g.rtStart->CreateSolidColorBrush(D2D1::ColorF(1.0f, 1.0f, 1.0f, 0.10f), &brBorder);
    g.rtStart->CreateSolidColorBrush(D2D1::ColorF(1.0f, 1.0f, 1.0f, 0.04f), &brCard);
    g.rtStart->CreateSolidColorBrush(D2D1::ColorF(1.0f, 1.0f, 1.0f, 0.11f), &brHover);
    g.rtStart->CreateSolidColorBrush(D2D1::ColorF(0.95f, 0.96f, 0.98f, 0.98f), &brText);
    g.rtStart->CreateSolidColorBrush(D2D1::ColorF(0.60f, 0.65f, 0.73f, 0.95f), &brMuted);
    g.rtStart->CreateSolidColorBrush(D2D1::ColorF(0.45f, 0.65f, 0.96f, 0.95f), &brAccent);

    g.rtStart->DrawRectangle(D2D1::RectF(0.5f, 0.5f, w - 0.5f, h - 0.5f), brBorder, 1.0f);

    // Search box frame behind HWND Edit control
    D2D1_RECT_F searchFrame = D2D1::RectF(24.0f, 22.0f, w - 24.0f, 58.0f);
    g.rtStart->FillRoundedRectangle(D2D1::RoundedRect(searchFrame, 8.0f, 8.0f), brCard);
    g.rtStart->DrawRoundedRectangle(D2D1::RoundedRect(searchFrame, 8.0f, 8.0f), brBorder, 1.0f);

    // Section Title
    std::wstring sectionTitle = g.searchQuery.empty() ? L"Pinned & Applications" : L"Search Results";
    if (g.fmtUiBold) {
        g.rtStart->DrawTextW(sectionTitle.c_str(), static_cast<UINT32>(sectionTitle.size()),
            g.fmtUiBold, D2D1::RectF(26.0f, 74.0f, w - 26.0f, 96.0f), brText);
    }

    // Grid of up to 12 items (4 cols x 3 rows)
    g.startItemRects.clear();
    const int cols = 4;
    const float padX = 24.0f;
    const float startY = 104.0f;
    const float gap = 10.0f;
    const float cellW = (w - padX * 2.0f - gap * (cols - 1)) / cols;
    const float cellH = 104.0f;

    size_t count = std::min<size_t>(12, g.filteredApps.size());
    for (size_t i = 0; i < count; ++i) {
        int col = static_cast<int>(i % cols);
        int row = static_cast<int>(i / cols);
        float cx = padX + static_cast<float>(col) * (cellW + gap);
        float cy = startY + static_cast<float>(row) * (cellH + gap);
        D2D1_RECT_F cell = D2D1::RectF(cx, cy, cx + cellW, cy + cellH);
        g.startItemRects.push_back(cell);

        bool hovered = (static_cast<int>(i) == g.hoveredStartIdx);
        g.rtStart->FillRoundedRectangle(D2D1::RoundedRect(cell, 8.0f, 8.0f), hovered ? brHover : brCard);
        if (hovered) {
            g.rtStart->DrawRoundedRectangle(D2D1::RoundedRect(cell, 8.0f, 8.0f), brBorder, 1.0f);
        }

        // Icon tile
        float icSize = 36.0f;
        float icX = cx + (cellW - icSize) * 0.5f;
        float icY = cy + 16.0f;
        D2D1_RECT_F icRect = D2D1::RectF(icX, icY, icX + icSize, icY + icSize);
        g.rtStart->FillRoundedRectangle(D2D1::RoundedRect(icRect, 8.0f, 8.0f), brHover);
        std::wstring mono = g.filteredApps[i].name.substr(0, 1);
        if (g.fmtTitle) {
            g.fmtTitle->SetTextAlignment(DWRITE_TEXT_ALIGNMENT_CENTER);
            g.rtStart->DrawTextW(mono.c_str(), static_cast<UINT32>(mono.size()), g.fmtTitle,
                D2D1::RectF(icRect.left, icRect.top + 7.0f, icRect.right, icRect.bottom), brAccent);
            g.fmtTitle->SetTextAlignment(DWRITE_TEXT_ALIGNMENT_LEADING);
        }

        if (g.fmtSmall) {
            g.fmtSmall->SetTextAlignment(DWRITE_TEXT_ALIGNMENT_CENTER);
            D2D1_RECT_F labelRect = D2D1::RectF(cx + 6.0f, icY + icSize + 10.0f, cx + cellW - 6.0f, cy + cellH - 8.0f);
            g.rtStart->DrawTextW(g.filteredApps[i].name.c_str(),
                static_cast<UINT32>(g.filteredApps[i].name.size()), g.fmtSmall, labelRect, brText);
            g.fmtSmall->SetTextAlignment(DWRITE_TEXT_ALIGNMENT_LEADING);
        }
    }

    // Footer bar separator + user/power actions
    float footerY = h - 60.0f;
    g.rtStart->DrawLine(D2D1::Point2F(24.0f, footerY), D2D1::Point2F(w - 24.0f, footerY), brBorder, 1.0f);

    wchar_t userName[128] = L"Windows User";
    DWORD userLen = 128;
    GetUserNameW(userName, &userLen);
    if (g.fmtUi) {
        g.rtStart->DrawTextW(userName, static_cast<UINT32>(wcslen(userName)), g.fmtUi,
            D2D1::RectF(28.0f, footerY + 18.0f, 260.0f, h - 14.0f), brMuted);
    }

    // Power buttons: Lock, Sleep, Exit Shell
    const wchar_t* powerLabels[3] = {L"Lock", L"Sleep", L"Exit Nocturne"};
    float powerWidths[3] = {64.0f, 68.0f, 106.0f};
    g.powerItemRects.clear();
    float px = w - 24.0f;
    for (int i = 2; i >= 0; --i) {
        px -= powerWidths[i];
        D2D1_RECT_F pr = D2D1::RectF(px, footerY + 14.0f, px + powerWidths[i], h - 14.0f);
        g.powerItemRects.insert(g.powerItemRects.begin(), pr);
        bool hovered = (g.hoveredPowerIdx == i);
        if (hovered) {
            g.rtStart->FillRoundedRectangle(D2D1::RoundedRect(pr, 6.0f, 6.0f), brHover);
        }
        g.rtStart->DrawRoundedRectangle(D2D1::RoundedRect(pr, 6.0f, 6.0f), brBorder, 0.8f);
        if (g.fmtSmall) {
            g.fmtSmall->SetTextAlignment(DWRITE_TEXT_ALIGNMENT_CENTER);
            g.rtStart->DrawTextW(powerLabels[i], static_cast<UINT32>(wcslen(powerLabels[i])),
                g.fmtSmall, D2D1::RectF(pr.left, pr.top + 8.0f, pr.right, pr.bottom), brText);
            g.fmtSmall->SetTextAlignment(DWRITE_TEXT_ALIGNMENT_LEADING);
        }
        px -= 8.0f;
    }

    HRESULT hr = g.rtStart->EndDraw();
    if (hr == D2DERR_RECREATE_TARGET) {
        SafeRelease(g.rtStart);
    }

    SafeRelease(brBorder);
    SafeRelease(brCard);
    SafeRelease(brHover);
    SafeRelease(brText);
    SafeRelease(brMuted);
    SafeRelease(brAccent);
}

bool PtInD2DRect(const D2D1_RECT_F& r, int x, int y) {
    return x >= r.left && x <= r.right && y >= r.top && y <= r.bottom;
}

void ShowTrayContextMenu(HWND hwnd) {
    POINT pt{};
    GetCursorPos(&pt);
    HMENU menu = CreatePopupMenu();
    AppendMenuW(menu, MF_STRING, ID_TRAY_OPEN_START, L"Open Start Menu");
    AppendMenuW(menu, MF_SEPARATOR, 0, nullptr);
    AppendMenuW(menu, MF_STRING | (g.config.centerTaskbar ? MF_CHECKED : 0),
        ID_TRAY_TOGGLE_ALIGN, L"Center Taskbar Dock");
    AppendMenuW(menu, MF_STRING | (g.config.hideStockTaskbar ? MF_CHECKED : 0),
        ID_TRAY_TOGGLE_NATIVE_BAR, L"Hide Stock Windows Taskbar (Reversible)");
    AppendMenuW(menu, MF_STRING | (IsAutostartEnabled() ? MF_CHECKED : 0),
        ID_TRAY_TOGGLE_AUTOSTART, L"Launch on Windows Sign-In");
    AppendMenuW(menu, MF_SEPARATOR, 0, nullptr);
    AppendMenuW(menu, MF_STRING, ID_TRAY_EXIT, L"Exit Nocturne Shell (Restore Windows)");

    SetForegroundWindow(hwnd);
    TrackPopupMenu(menu, TPM_RIGHTBUTTON, pt.x, pt.y, 0, hwnd, nullptr);
    DestroyMenu(menu);
}

LRESULT CALLBACK TaskbarWndProc(HWND hwnd, UINT msg, WPARAM wParam, LPARAM lParam) {
    switch (msg) {
        case WM_CREATE:
            EnableWindows11DarkGlass(hwnd);
            SetTimer(hwnd, ID_CLOCK_TIMER, 1000, nullptr);
            return 0;

        case WM_TIMER:
            if (wParam == ID_CLOCK_TIMER) {
                RefreshRunningWindows();
                InvalidateRect(hwnd, nullptr, FALSE);
            }
            return 0;

        case WM_HOTKEY:
            if (wParam == ID_HOTKEY_START) {
                ToggleStartMenu(!g.startMenuOpen, true);
            } else if (wParam == ID_HOTKEY_PANIC) {
                RestoreSystemSafety();
                PostQuitMessage(0);
            }
            return 0;

        case WM_MOUSEMOVE: {
            int x = GET_X_LPARAM(lParam);
            int y = GET_Y_LPARAM(lParam);
            TRACKMOUSEEVENT tme{sizeof(tme), TME_LEAVE, hwnd, 0};
            TrackMouseEvent(&tme);

            bool sBtn = PtInD2DRect(g.rectStartBtn, x, y);
            bool srBtn = PtInD2DRect(g.rectSearchBtn, x, y);
            int idx = -1;
            for (size_t i = 0; i < g.taskbarItemRects.size(); ++i) {
                if (PtInD2DRect(g.taskbarItemRects[i], x, y)) {
                    idx = static_cast<int>(i);
                    break;
                }
            }
            if (sBtn != g.hoveredStartBtn || srBtn != g.hoveredSearchBtn || idx != g.hoveredTaskIdx) {
                g.hoveredStartBtn = sBtn;
                g.hoveredSearchBtn = srBtn;
                g.hoveredTaskIdx = idx;
                InvalidateRect(hwnd, nullptr, FALSE);
            }
            return 0;
        }

        case WM_MOUSELEAVE:
            g.hoveredStartBtn = false;
            g.hoveredSearchBtn = false;
            g.hoveredTaskIdx = -1;
            InvalidateRect(hwnd, nullptr, FALSE);
            return 0;

        case WM_LBUTTONUP: {
            int x = GET_X_LPARAM(lParam);
            int y = GET_Y_LPARAM(lParam);
            if (PtInD2DRect(g.rectStartBtn, x, y)) {
                ToggleStartMenu(!g.startMenuOpen, false);
                return 0;
            }
            if (PtInD2DRect(g.rectSearchBtn, x, y)) {
                ToggleStartMenu(true, true);
                return 0;
            }
            std::vector<AppEntry> barItems;
            for (size_t i = 0; i < std::min<size_t>(5, g.pinnedApps.size()); ++i) {
                barItems.push_back(g.pinnedApps[i]);
            }
            for (const auto& rw : g.runningWindows) {
                if (barItems.size() >= 8) break;
                barItems.push_back(rw);
            }
            for (size_t i = 0; i < g.taskbarItemRects.size() && i < barItems.size(); ++i) {
                if (PtInD2DRect(g.taskbarItemRects[i], x, y)) {
                    ToggleStartMenu(false);
                    LaunchApp(barItems[i]);
                    return 0;
                }
            }
            return 0;
        }

        case WM_RBUTTONUP:
            ShowTrayContextMenu(hwnd);
            return 0;

        case WM_TRAYICON:
            if (LOWORD(lParam) == WM_RBUTTONUP) {
                ShowTrayContextMenu(hwnd);
            } else if (LOWORD(lParam) == WM_LBUTTONUP) {
                ToggleStartMenu(!g.startMenuOpen, false);
            }
            return 0;

        case WM_COMMAND:
            switch (LOWORD(wParam)) {
                case ID_TRAY_OPEN_START:
                    ToggleStartMenu(true, true);
                    break;
                case ID_TRAY_TOGGLE_ALIGN:
                    g.config.centerTaskbar = !g.config.centerTaskbar;
                    SaveConfig();
                    InvalidateRect(hwnd, nullptr, FALSE);
                    break;
                case ID_TRAY_TOGGLE_NATIVE_BAR:
                    g.config.hideStockTaskbar = !g.config.hideStockTaskbar;
                    SaveConfig();
                    SetStockTaskbarVisible(!g.config.hideStockTaskbar);
                    PositionTaskbar();
                    break;
                case ID_TRAY_TOGGLE_AUTOSTART:
                    ToggleAutostart();
                    break;
                case ID_TRAY_EXIT:
                    RestoreSystemSafety();
                    PostQuitMessage(0);
                    break;
            }
            return 0;

        case WM_PAINT: {
            PAINTSTRUCT ps{};
            BeginPaint(hwnd, &ps);
            RenderTaskbar();
            EndPaint(hwnd, &ps);
            return 0;
        }

        case WM_DISPLAYCHANGE:
            PositionTaskbar();
            return 0;

        case WM_ENDSESSION:
        case WM_DESTROY:
            RestoreSystemSafety();
            Shell_NotifyIconW(NIM_DELETE, &g.nid);
            PostQuitMessage(0);
            return 0;
    }
    return DefWindowProcW(hwnd, msg, wParam, lParam);
}

LRESULT CALLBACK StartMenuWndProc(HWND hwnd, UINT msg, WPARAM wParam, LPARAM lParam) {
    switch (msg) {
        case WM_CREATE:
            EnableWindows11DarkGlass(hwnd);
            g.hSearchFont = CreateFontW(-15, 0, 0, 0, FW_NORMAL, FALSE, FALSE, FALSE,
                DEFAULT_CHARSET, OUT_DEFAULT_PRECIS, CLIP_DEFAULT_PRECIS, CLEARTYPE_QUALITY,
                DEFAULT_PITCH | FF_SWISS, L"Segoe UI");
            g.hSearchBrush = CreateSolidBrush(RGB(20, 23, 30));
            g.hwndSearchEdit = CreateWindowExW(
                0, L"EDIT", L"",
                WS_CHILD | WS_VISIBLE | ES_AUTOHSCROLL,
                38, 29, 544, 22,
                hwnd, reinterpret_cast<HMENU>(static_cast<INT_PTR>(ID_SEARCH_EDIT)), g.hInst, nullptr);
            SendMessageW(g.hwndSearchEdit, WM_SETFONT, reinterpret_cast<WPARAM>(g.hSearchFont), TRUE);
            SendMessageW(g.hwndSearchEdit, EM_SETCUEBANNER, TRUE,
                reinterpret_cast<LPARAM>(L"Type to search apps, settings, or utilities..."));
            return 0;

        case WM_CTLCOLOREDIT: {
            HDC hdc = reinterpret_cast<HDC>(wParam);
            SetTextColor(hdc, RGB(240, 243, 248));
            SetBkColor(hdc, RGB(20, 23, 30));
            return reinterpret_cast<LRESULT>(g.hSearchBrush);
        }

        case WM_COMMAND:
            if (HIWORD(wParam) == EN_CHANGE && LOWORD(wParam) == ID_SEARCH_EDIT) {
                wchar_t buf[256]{};
                GetWindowTextW(g.hwndSearchEdit, buf, 256);
                g.searchQuery = buf;
                ApplySearchFilter();
                InvalidateRect(hwnd, nullptr, FALSE);
            }
            return 0;

        case WM_ACTIVATE:
            if (LOWORD(wParam) == WA_INACTIVE && g.startMenuOpen) {
                HWND next = reinterpret_cast<HWND>(lParam);
                if (next != g.hwndTaskbar && next != g.hwndSearchEdit) {
                    ToggleStartMenu(false);
                }
            }
            return 0;

        case WM_KEYDOWN:
            if (wParam == VK_ESCAPE) {
                ToggleStartMenu(false);
            }
            return 0;

        case WM_MOUSEMOVE: {
            int x = GET_X_LPARAM(lParam);
            int y = GET_Y_LPARAM(lParam);
            TRACKMOUSEEVENT tme{sizeof(tme), TME_LEAVE, hwnd, 0};
            TrackMouseEvent(&tme);

            int sIdx = -1;
            for (size_t i = 0; i < g.startItemRects.size(); ++i) {
                if (PtInD2DRect(g.startItemRects[i], x, y)) {
                    sIdx = static_cast<int>(i);
                    break;
                }
            }
            int pIdx = -1;
            for (size_t i = 0; i < g.powerItemRects.size(); ++i) {
                if (PtInD2DRect(g.powerItemRects[i], x, y)) {
                    pIdx = static_cast<int>(i);
                    break;
                }
            }
            if (sIdx != g.hoveredStartIdx || pIdx != g.hoveredPowerIdx) {
                g.hoveredStartIdx = sIdx;
                g.hoveredPowerIdx = pIdx;
                InvalidateRect(hwnd, nullptr, FALSE);
            }
            return 0;
        }

        case WM_MOUSELEAVE:
            g.hoveredStartIdx = -1;
            g.hoveredPowerIdx = -1;
            InvalidateRect(hwnd, nullptr, FALSE);
            return 0;

        case WM_LBUTTONUP: {
            int x = GET_X_LPARAM(lParam);
            int y = GET_Y_LPARAM(lParam);
            for (size_t i = 0; i < g.startItemRects.size() && i < g.filteredApps.size(); ++i) {
                if (PtInD2DRect(g.startItemRects[i], x, y)) {
                    AppEntry chosen = g.filteredApps[i];
                    ToggleStartMenu(false);
                    LaunchApp(chosen);
                    return 0;
                }
            }
            for (size_t i = 0; i < g.powerItemRects.size(); ++i) {
                if (PtInD2DRect(g.powerItemRects[i], x, y)) {
                    ToggleStartMenu(false);
                    if (i == 0) {
                        LockWorkStation();
                    } else if (i == 1) {
                        ShellExecuteW(nullptr, L"open", L"rundll32.exe", L"powrprof.dll,SetSuspendState 0,1,0", nullptr, SW_HIDE);
                    } else if (i == 2) {
                        RestoreSystemSafety();
                        PostQuitMessage(0);
                    }
                    return 0;
                }
            }
            return 0;
        }

        case WM_PAINT: {
            PAINTSTRUCT ps{};
            BeginPaint(hwnd, &ps);
            RenderStartMenu();
            EndPaint(hwnd, &ps);
            return 0;
        }

        case WM_DESTROY:
            if (g.hSearchFont) DeleteObject(g.hSearchFont);
            if (g.hSearchBrush) DeleteObject(g.hSearchBrush);
            return 0;
    }
    return DefWindowProcW(hwnd, msg, wParam, lParam);
}

} // namespace

int WINAPI wWinMain(HINSTANCE hInstance, HINSTANCE, PWSTR, int) {
    // Single-instance mutex to prevent duplicate bars
    HANDLE hMutex = CreateMutexW(nullptr, TRUE, L"Local\\NocturneShellSingleInstance");
    if (GetLastError() == ERROR_ALREADY_EXISTS) {
        if (hMutex) CloseHandle(hMutex);
        return 0;
    }

    SetProcessDpiAwarenessContext(DPI_AWARENESS_CONTEXT_PER_MONITOR_AWARE_V2);
    SetUnhandledExceptionFilter(CrashSafetyFilter);
    CoInitializeEx(nullptr, COINIT_APARTMENTTHREADED);

    g.hInst = hInstance;
    LoadConfig();
    BuildPinnedApps();
    DiscoverStartMenuApps();
    RefreshRunningWindows();

    WNDCLASSEXW wcTaskbar{sizeof(wcTaskbar)};
    wcTaskbar.style = CS_HREDRAW | CS_VREDRAW;
    wcTaskbar.lpfnWndProc = TaskbarWndProc;
    wcTaskbar.hInstance = hInstance;
    wcTaskbar.hCursor = LoadCursorW(nullptr, IDC_ARROW);
    wcTaskbar.lpszClassName = L"NocturneTaskbarClass";
    RegisterClassExW(&wcTaskbar);

    WNDCLASSEXW wcStart{sizeof(wcStart)};
    wcStart.style = CS_HREDRAW | CS_VREDRAW;
    wcStart.lpfnWndProc = StartMenuWndProc;
    wcStart.hInstance = hInstance;
    wcStart.hCursor = LoadCursorW(nullptr, IDC_ARROW);
    wcStart.lpszClassName = L"NocturneStartMenuClass";
    RegisterClassExW(&wcStart);

    g.hwndTaskbar = CreateWindowExW(
        WS_EX_TOPMOST | WS_EX_TOOLWINDOW,
        L"NocturneTaskbarClass", L"Nocturne Shell",
        WS_POPUP | WS_VISIBLE,
        0, 0, 800, 54,
        nullptr, nullptr, hInstance, nullptr);

    g.hwndStartMenu = CreateWindowExW(
        WS_EX_TOPMOST | WS_EX_TOOLWINDOW,
        L"NocturneStartMenuClass", L"Nocturne Start",
        WS_POPUP,
        0, 0, 620, 540,
        nullptr, nullptr, hInstance, nullptr);

    if (g.config.hideStockTaskbar) {
        SetStockTaskbarVisible(false);
    }
    PositionTaskbar();

    // System tray icon for instant recovery & settings
    g.nid.cbSize = sizeof(g.nid);
    g.nid.hWnd = g.hwndTaskbar;
    g.nid.uID = 1;
    g.nid.uFlags = NIF_ICON | NIF_MESSAGE | NIF_TIP;
    g.nid.uCallbackMessage = WM_TRAYICON;
    g.nid.hIcon = LoadIconW(nullptr, IDI_APPLICATION);
    wcscpy_s(g.nid.szTip, L"Nocturne Shell (Right-click for options)");
    Shell_NotifyIconW(NIM_ADD, &g.nid);

    // Hotkeys: Alt+Space opens Nocturne Start; Ctrl+Alt+Home emergency restores stock Windows taskbar & exits
    RegisterHotKey(g.hwndTaskbar, ID_HOTKEY_START, MOD_ALT, VK_SPACE);
    RegisterHotKey(g.hwndTaskbar, ID_HOTKEY_PANIC, MOD_CONTROL | MOD_ALT, VK_HOME);

    MSG msg{};
    while (GetMessageW(&msg, nullptr, 0, 0) > 0) {
        TranslateMessage(&msg);
        DispatchMessageW(&msg);
    }

    RestoreSystemSafety();
    SafeRelease(g.rtTaskbar);
    SafeRelease(g.rtStart);
    SafeRelease(g.fmtUi);
    SafeRelease(g.fmtUiBold);
    SafeRelease(g.fmtTitle);
    SafeRelease(g.fmtSmall);
    SafeRelease(g.fmtClock);
    SafeRelease(g.dwriteFactory);
    SafeRelease(g.d2dFactory);
    CoUninitialize();
    if (hMutex) CloseHandle(hMutex);
    return 0;
}
