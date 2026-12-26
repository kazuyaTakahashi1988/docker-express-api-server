/* -----------------------------------------------
 * HTTP サーバー設定
 * ----------------------------------------------- */

const value = process.env.PORT || "3030";
const port = Number.parseInt(value, 10);
if (port < 0 || port > 65535) throw new Error("Invalid PORT");

// 数値ポートと名前付きパイプの両方に対応
export const serverPort = Number.isNaN(port) ? value : port;
