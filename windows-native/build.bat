@echo off
setlocal
if not exist dist mkdir dist
cl /nologo /std:c++20 /O2 /MT /W4 /EHsc /DUNICODE /D_UNICODE src\main.cpp /Fe:dist\NocturneShell.exe /link /SUBSYSTEM:WINDOWS
if errorlevel 1 exit /b 1
echo Built dist\NocturneShell.exe successfully.
