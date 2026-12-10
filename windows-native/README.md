# Nocturne Shell — Dark Aesthetic Windows 11 Desktop, Taskbar & Start Menu

Native Win32 C++20 + Direct2D/DirectWrite shell overlay for Windows 11.

## Safety & Zero-Load Guarantees

- **Zero System Modification**: Never patches `explorer.exe`, never modifies `System32`, and never alters `HKLM\...\Winlogon\Shell`.
- **Per-User Safe Install**: Installs to `%LocalAppData%\NocturneShell` without requiring UAC elevation.
- **Instant Recovery**: Always restores the stock Windows taskbar on exit, crash guard, Windows sign-out, or `Ctrl + Alt + Home`.
- **Near-Zero Resource Load**: Pure event-driven `GetMessageW` Win32 loop (~0.0% idle CPU, ~4–9 MB RAM, single ~350 KB binary).

## Shortcuts

- `Alt + Space`: Open / toggle the Nocturne Start Menu with live app search
- `Ctrl + Alt + Home`: Emergency restore stock Windows taskbar and exit cleanly
- Right-click the taskbar or tray icon for alignment, autostart, and taskbar visibility controls
