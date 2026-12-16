import qrcode from "qrcode-generator";
import { DomDocumentHelper } from "../global_variables_utils";

export type QrCodeErrorCorrection = "L" | "M" | "Q" | "H";

export interface IQrCodeOptions {
  size?: number;
  margin?: number;
  version?: number;
  errorCorrection?: QrCodeErrorCorrection;
  darkColor?: string;
  lightColor?: string;
}

const errorCorrectionLevels: Array<QrCodeErrorCorrection> = ["L", "M", "Q", "H"];

export function normalizeQrCodeVersion(version: number): number {
  const value = Math.floor(Number(version));
  return value >= 1 && value <= 40 ? value : 0;
}

export function normalizeQrCodeErrorCorrection(level: string): QrCodeErrorCorrection {
  const value = typeof level === "string" ? level.toUpperCase() as QrCodeErrorCorrection : undefined;
  return errorCorrectionLevels.indexOf(value) > -1 ? value : "M";
}

const defaultQrCodeOptions = { size: 200, margin: 4, darkColor: "#000000", lightColor: "#ffffff" };

function toUtf8BinaryString(text: string): string {
  // qrcode-generator converts each character to a byte with `charCode & 0xff`, which breaks non-Latin text.
  // Passing UTF-8 bytes as characters keeps the encoded payload readable by any scanner.
  const bytes = new TextEncoder().encode(text);
  let res = "";
  for (let i = 0; i < bytes.length; i++) {
    res += String.fromCharCode(bytes[i]);
  }
  return res;
}

export function createQrCodeMatrix(text: string, options?: IQrCodeOptions): Array<Array<boolean>> | null {
  if (!text) return null;
  try {
    const version = normalizeQrCodeVersion(options && options.version) as Parameters<typeof qrcode>[0];
    const level = normalizeQrCodeErrorCorrection(options && options.errorCorrection);
    const qr = qrcode(version, level);
    qr.addData(toUtf8BinaryString(text), "Byte");
    qr.make();
    return readQrCodeMatrix(qr);
  } catch{
    return null;
  }
}

function readQrCodeMatrix(qr: ReturnType<typeof qrcode>): Array<Array<boolean>> {
  const count = qr.getModuleCount();
  const res: Array<Array<boolean>> = [];
  for (let row = 0; row < count; row++) {
    const cells: Array<boolean> = [];
    for (let col = 0; col < count; col++) {
      cells.push(qr.isDark(row, col));
    }
    res.push(cells);
  }
  return res;
}

function getOptions(options?: IQrCodeOptions) {
  const res = Object.assign({}, defaultQrCodeOptions, options);
  if (!(res.size > 0)) res.size = defaultQrCodeOptions.size;
  if (!(res.margin >= 0)) res.margin = defaultQrCodeOptions.margin;
  return res;
}

export function createQrCodeSvg(text: string, options?: IQrCodeOptions): string {
  const matrix = createQrCodeMatrix(text, options);
  if (!matrix) return "";
  const opt = getOptions(options);
  const total = matrix.length + opt.margin * 2;
  let path = "";
  for (let row = 0; row < matrix.length; row++) {
    let col = 0;
    while(col < matrix.length) {
      if (!matrix[row][col]) {
        col++;
        continue;
      }
      const start = col;
      while(col < matrix.length && matrix[row][col]) col++;
      const len = col - start;
      path += "M" + (start + opt.margin) + " " + (row + opt.margin) + "h" + len + "v1h-" + len + "z";
    }
  }
  return "<svg xmlns=\"http://www.w3.org/2000/svg\" width=\"" + opt.size + "\" height=\"" + opt.size +
    "\" viewBox=\"0 0 " + total + " " + total + "\" shape-rendering=\"crispEdges\">" +
    "<rect width=\"" + total + "\" height=\"" + total + "\" fill=\"" + opt.lightColor + "\"/>" +
    "<path d=\"" + path + "\" fill=\"" + opt.darkColor + "\"/></svg>";
}

export function createQrCodeSvgDataUrl(text: string, options?: IQrCodeOptions): string {
  const svg = createQrCodeSvg(text, options);
  return svg ? "data:image/svg+xml;charset=utf-8," + encodeURIComponent(svg) : "";
}

export function createQrCodePngDataUrl(text: string, options?: IQrCodeOptions): string {
  const matrix = createQrCodeMatrix(text, options);
  if (!matrix) return "";
  const canvas = DomDocumentHelper.createElement("canvas") as HTMLCanvasElement;
  const context = canvas?.getContext && canvas.getContext("2d");
  if (!context) return "";
  const opt = getOptions(options);
  const size = Math.round(opt.size);
  const total = matrix.length + opt.margin * 2;
  canvas.width = size;
  canvas.height = size;
  context.fillStyle = opt.lightColor;
  context.fillRect(0, 0, size, size);
  context.fillStyle = opt.darkColor;
  // Rounded cell bounds keep module edges on whole pixels, so a scanner reads sharp edges at any output size.
  const pos = (index: number): number => Math.round((index + opt.margin) * size / total);
  for (let row = 0; row < matrix.length; row++) {
    for (let col = 0; col < matrix.length; col++) {
      if (matrix[row][col]) {
        const x = pos(col);
        const y = pos(row);
        context.fillRect(x, y, pos(col + 1) - x, pos(row + 1) - y);
      }
    }
  }
  return canvas.toDataURL("image/png");
}
