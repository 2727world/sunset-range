@echo off
setlocal
chcp 65001 >nul
title Sunset Range
pushd "%~dp0"
"runtime\node.exe" "tools\windows\launch.mjs"
if errorlevel 1 pause
popd
