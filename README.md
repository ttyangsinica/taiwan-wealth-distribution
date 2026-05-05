# 台灣財富分配資料庫網站

這個靜態網站呈現政治大學台灣研究中心團隊建構的台灣財富分配資訊，資料期間為 2004-2023 年。

## 內容

- 頂端財富佔比：前 10%、前 1%、前 0.1%、前 0.01%
- 整體財富吉尼係數
- 不同財富等級的平均資產組成
- 各年齡群體平均財富
- 2023 年相對 2004 年的單歲年齡財富成長率

## 資料來源

原始資料來自：

`wealth_20260424_中文版.xlsx`

原始說明文件為：

`README_中文版.md`

資料來源標示為台灣財政部財稅資料中心（財政資訊中心）。網站使用 `couple_23_pind` 版本，即夫妻財富合計後除以 2 的個人化版本。

## 更新資料

在本機重新產生網站用 JSON：

```powershell
$xlsx = "C:\nest\Dropbox\Working_Papers\財富分配_2004_2023更新版\0_data\wealth_20260424_中文版.xlsx"
python scripts\build_data.py $xlsx data\wealth.json
```

若使用 Codex bundled Python，請改用 Codex 顯示的 Python 執行檔路徑。

## GitHub Pages

此專案可直接部署到 GitHub Pages。建議設定：

- Repository name: `taiwan-wealth-distribution`
- Pages source: `Deploy from a branch`
- Branch: `main`
- Folder: `/root`
