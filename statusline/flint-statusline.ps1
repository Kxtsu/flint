# Flint statusline badge: [FLINT] or [FLINT:LITE|ULTRA]. Claude Code pipes session JSON on stdin.
$ClaudeDir = if ($env:CLAUDE_CONFIG_DIR) { $env:CLAUDE_CONFIG_DIR } else { Join-Path $HOME ".claude" }
$Id = "default"
try { $Id = ([Console]::In.ReadToEnd() | ConvertFrom-Json).session_id } catch {}
if ($Id -notmatch '^[\w-]{1,128}$') { $Id = "default" }
$Flag = Join-Path $ClaudeDir "flint\sessions\$Id"
if (-not (Test-Path $Flag)) { exit 0 }
$Mode = (Get-Content $Flag -TotalCount 1).Trim()
if ($Mode -notin @("lite", "full", "ultra")) { exit 0 }
$Esc = [char]27
$Color = if ($Mode -eq "ultra") { "173" } else { "108" }
$Label = if ($Mode -eq "full") { "[FLINT]" } else { "[FLINT:$($Mode.ToUpperInvariant())]" }
[Console]::Write("${Esc}[38;5;${Color}m$Label${Esc}[0m")
