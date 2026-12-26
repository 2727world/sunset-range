@echo off
setlocal
chcp 65001 >nul
title Sunset Range - Database
pushd "%~dp0"
"runtime\node.exe" "tools\windows\launch.mjs" --stats
popd
pause
