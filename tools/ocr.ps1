param([string[]]$Paths)
Add-Type -AssemblyName System.Runtime.WindowsRuntime
$null=[Windows.Storage.StorageFile,Windows.Storage,ContentType=WindowsRuntime]
$null=[Windows.Graphics.Imaging.BitmapDecoder,Windows.Foundation,ContentType=WindowsRuntime]
$null=[Windows.Media.Ocr.OcrEngine,Windows.Foundation,ContentType=WindowsRuntime]
$method=([System.WindowsRuntimeSystemExtensions].GetMethods() | Where-Object { $_.Name -eq 'AsTask' -and $_.GetParameters().Count -eq 1 -and $_.GetParameters()[0].ParameterType.Name -eq 'IAsyncOperation`1' })[0]
function Wait-Win($op,$type){$t=$method.MakeGenericMethod($type).Invoke($null,@($op));$t.Wait();$t.Result}
$engine=[Windows.Media.Ocr.OcrEngine]::TryCreateFromUserProfileLanguages()
foreach($p in $Paths){
$file=Wait-Win ([Windows.Storage.StorageFile]::GetFileFromPathAsync((Resolve-Path -LiteralPath $p).Path)) ([Windows.Storage.StorageFile]);$stream=Wait-Win ($file.OpenReadAsync()) ([Windows.Storage.Streams.IRandomAccessStreamWithContentType]);$decoder=Wait-Win ([Windows.Graphics.Imaging.BitmapDecoder]::CreateAsync($stream)) ([Windows.Graphics.Imaging.BitmapDecoder]);$bitmap=Wait-Win ($decoder.GetSoftwareBitmapAsync()) ([Windows.Graphics.Imaging.SoftwareBitmap]);$result=Wait-Win ($engine.RecognizeAsync($bitmap)) ([Windows.Media.Ocr.OcrResult]);$stream.Dispose();$result.Text.Substring(0,[Math]::Min($result.Text.Length,350))}
