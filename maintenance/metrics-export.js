(() => {
  "use strict";
  const picker = document.getElementById("workbook");
  const result = document.getElementById("result");
  const button = document.getElementById("save");
  const reasons = {
    workbook:"‘저널 IF’ 시트와 열 제목을 확인하세요.",
    year:"B2의 연도와 해당 연도의 데이터 행을 확인하세요.",
    size:"4 MiB 이하의 엑셀 파일을 선택하세요.",
    key:"저널 키와 학술지명을 확인하세요.",
    duplicate:"같은 저널·연도가 중복되었습니다.",
    value:"JIF 또는 수식의 계산 결과를 확인하세요.",
    rank:"JCR 분야명과 순위·저널 수를 확인하세요."
  };
  let current = null, version = 0;
  picker.addEventListener("change", async () => {
    const generation = ++version;
    const file = picker.files[0];
    button.disabled = true;
    current = null;
    result.textContent = "";
    if (!file) return;
    try {
      if (file.size > 4 * 1024 * 1024) throw new Error("size");
      const data = await file.arrayBuffer();
      if (generation !== version) return;
      current = window.AQMA_WORKBOOK.convert(window.AQMA_JOURNAL_METRICS, data);
      const {year,summary} = current;
      result.textContent = year + "년 지표 · JIF " + summary.jifJournals + "종 · mrnIF " + summary.mrnJournals + "종";
      button.disabled = false;
    } catch (error) {
      if (generation !== version) return;
      const [key,row] = String(error.message).split(":");
      result.textContent = (row && /^\d+$/.test(row) ? row + "행 · " : "") + (reasons[key] || "파일을 읽을 수 없습니다.");
    }
  });
  button.addEventListener("click", () => {
    if (!current) return;
    const url = URL.createObjectURL(new Blob([current.javascript],{type:"text/javascript;charset=utf-8"}));
    const link = document.createElement("a");
    link.href = url;
    link.download = "journal-metrics.js";
    document.body.append(link);
    link.click();
    link.remove();
    window.setTimeout(() => URL.revokeObjectURL(url),10000);
  });
})();
