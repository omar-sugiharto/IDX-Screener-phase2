# Registers a Windows scheduled task that runs the screener every weekday at 18:00.
# If the laptop is off or asleep at 18:00, it runs as soon as you next log in.
$ErrorActionPreference = "Stop"
$root = Split-Path -Parent $PSScriptRoot
$pythonw = Join-Path $root ".venv\Scripts\pythonw.exe"
$script = Join-Path $root "run_daily.py"

try {
    $action = New-ScheduledTaskAction -Execute $pythonw -Argument "`"$script`"" -WorkingDirectory $root
    $trigger = New-ScheduledTaskTrigger -Weekly -DaysOfWeek Monday, Tuesday, Wednesday, Thursday, Friday -At "18:00"
    $settings = New-ScheduledTaskSettingsSet -StartWhenAvailable -AllowStartIfOnBatteries `
        -DontStopIfGoingOnBatteries -ExecutionTimeLimit (New-TimeSpan -Hours 1)
    Register-ScheduledTask -TaskName "IDX Screener Daily" -Action $action -Trigger $trigger `
        -Settings $settings -Description "Downloads IDX data and saves the screener results for the website" -Force | Out-Null
    Write-Host "      Scheduled task 'IDX Screener Daily' created."
}
catch {
    Write-Host "      Could not create the scheduled task: $($_.Exception.Message)"
    Write-Host "      The screener still works; use run_now.bat to update it by hand."
}
