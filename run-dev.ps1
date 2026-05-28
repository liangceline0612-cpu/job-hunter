# 绕过 PowerShell 对 npm.ps1 的执行策略限制
Set-Location $PSScriptRoot
& npm.cmd run dev
