!include "MUI2.nsh"

Name "Nocturne Shell"
OutFile "dist\NocturneShell-Setup.exe"
Unicode True
InstallDir "$LOCALAPPDATA\NocturneShell"
InstallDirRegKey HKCU "Software\NocturneShell" "InstallDir"
RequestExecutionLevel user

!define MUI_ABORTWARNING

!insertmacro MUI_PAGE_WELCOME
!insertmacro MUI_PAGE_DIRECTORY
!insertmacro MUI_PAGE_INSTFILES
!define MUI_FINISHPAGE_RUN "$INSTDIR\NocturneShell.exe"
!define MUI_FINISHPAGE_RUN_TEXT "Launch Nocturne Shell now"
!insertmacro MUI_PAGE_FINISH

!insertmacro MUI_UNPAGE_CONFIRM
!insertmacro MUI_UNPAGE_INSTFILES

!insertmacro MUI_LANGUAGE "English"

Section "Nocturne Shell" SecMain
    SetOutPath "$INSTDIR"
    File "dist\NocturneShell.exe"

    WriteRegStr HKCU "Software\NocturneShell" "InstallDir" "$INSTDIR"
    WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\NocturneShell" "DisplayName" "Nocturne Shell"
    WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\NocturneShell" "UninstallString" "$\"$INSTDIR\Uninstall.exe$\""
    WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\NocturneShell" "DisplayVersion" "1.0.0"
    WriteRegStr HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\NocturneShell" "Publisher" "Nocturne Shell"
    WriteRegDWORD HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\NocturneShell" "NoModify" 1
    WriteRegDWORD HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\NocturneShell" "NoRepair" 1

    CreateDirectory "$SMPROGRAMS\Nocturne Shell"
    CreateShortcut "$SMPROGRAMS\Nocturne Shell\Nocturne Shell.lnk" "$INSTDIR\NocturneShell.exe"
    CreateShortcut "$SMPROGRAMS\Nocturne Shell\Uninstall Nocturne Shell.lnk" "$INSTDIR\Uninstall.exe"

    WriteUninstaller "$INSTDIR\Uninstall.exe"
SectionEnd

Section "Uninstall"
    nsExec::ExecToLog 'taskkill /F /IM NocturneShell.exe'
    Delete "$SMPROGRAMS\Nocturne Shell\Nocturne Shell.lnk"
    Delete "$SMPROGRAMS\Nocturne Shell\Uninstall Nocturne Shell.lnk"
    RMDir "$SMPROGRAMS\Nocturne Shell"
    Delete "$INSTDIR\NocturneShell.exe"
    Delete "$INSTDIR\config.ini"
    Delete "$INSTDIR\Uninstall.exe"
    RMDir "$INSTDIR"
    DeleteRegKey HKCU "Software\NocturneShell"
    DeleteRegKey HKCU "Software\Microsoft\Windows\CurrentVersion\Uninstall\NocturneShell"
    DeleteRegValue HKCU "Software\Microsoft\Windows\CurrentVersion\Run" "NocturneShell"
SectionEnd
