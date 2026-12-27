# Downloads the MiniLM embedding model files from Hugging Face into the repo,
# so the app can load the model SAME-ORIGIN (no CDN / no CORS / no CSP issues).
# Run this once on Windows (where huggingface.co is reachable):
#   cd C:\Users\mitch\Desktop\quran-assistant
#   powershell -ExecutionPolicy Bypass -File scripts\fetch_model.ps1

$ErrorActionPreference = "Stop"
$base  = "https://huggingface.co/Xenova/all-MiniLM-L6-v2/resolve/main"
$dest  = Join-Path $PSScriptRoot "..\docs\vendor\models\Xenova\all-MiniLM-L6-v2"
New-Item -ItemType Directory -Force -Path $dest            | Out-Null
New-Item -ItemType Directory -Force -Path "$dest\onnx"     | Out-Null

$files = @(
  "config.json",
  "tokenizer.json",
  "tokenizer_config.json",
  "onnx/model_quantized.onnx"
)

foreach ($f in $files) {
  $url = "$base/$f"
  $out = Join-Path $dest $f
  Write-Host "Downloading $f ..."
  Invoke-WebRequest -Uri $url -OutFile $out -UseBasicParsing
  $kb = [math]::Round((Get-Item $out).Length / 1KB, 1)
  Write-Host "  saved $f ($kb KB)"
}
Write-Host ""
Write-Host "Done. Model files are in docs\vendor\models\Xenova\all-MiniLM-L6-v2"
Write-Host "Now: git add docs/vendor; git commit -m 'Self-host model'; git push origin main"
