import { QuestionNonValue } from "./questionnonvalue";
import { Serializer } from "./jsonobject";
import { property } from "./decorators";
import { QuestionFactory } from "./questionfactory";
import { ConsoleWarnings } from "./console-warnings";
import { createQrCodePngDataUrl, createQrCodeSvg, createQrCodeSvgDataUrl, IQrCodeOptions, normalizeQrCodeErrorCorrection, normalizeQrCodeVersion, QrCodeErrorCorrection } from "./utils/qrcode";

export class QuestionQrCodeModel extends QuestionNonValue {
  private imageUrlCache: { key: string, url: string };

  public getType(): string {
    return "qrcode";
  }
  @property({ localizable: true }) text: string;
  @property() qrSize: number;
  @property({ localizable: true }) altText: string;
  @property() version: number;
  @property() errorCorrection: string;
  @property() margin: number;

  public get renderedText(): string {
    return this.getLocStringHtml(this.locText);
  }
  public get renderedAltText(): string {
    return this.altText || this.renderedText;
  }
  public get renderedSize(): number {
    const size = Number(this.qrSize);
    return size > 0 ? size : 200;
  }
  public get renderedVersion(): number {
    return normalizeQrCodeVersion(this.version);
  }
  public get renderedErrorCorrection(): QrCodeErrorCorrection {
    return normalizeQrCodeErrorCorrection(this.errorCorrection);
  }
  public get renderedMargin(): number {
    const margin = Number(this.margin);
    return margin >= 0 ? margin : 4;
  }
  private getQrCodeOptions(): IQrCodeOptions {
    return {
      size: this.renderedSize,
      version: this.renderedVersion,
      errorCorrection: this.renderedErrorCorrection,
      margin: this.renderedMargin
    };
  }
  public getSvg(): string {
    return createQrCodeSvg(this.renderedText, this.getQrCodeOptions());
  }
  public getSvgDataUrl(): string {
    return this.renderedImageUrl;
  }
  public getPngDataUrl(): string {
    return createQrCodePngDataUrl(this.renderedText, this.getQrCodeOptions());
  }
  public get renderedImageUrl(): string {
    const text = this.renderedText;
    const options = this.getQrCodeOptions();
    const key = text + "\n" + options.size + "\n" + options.version + "\n" + options.errorCorrection + "\n" + options.margin;
    const cache = this.imageUrlCache;
    if (!!cache && cache.key === key) return cache.url;
    const url = createQrCodeSvgDataUrl(text, options);
    if (!url && !!text) {
      ConsoleWarnings.warn("The QR code of the question \"" + this.name + "\" cannot hold " + text.length + " characters. Shorten the text or raise version.");
    }
    this.imageUrlCache = { key: key, url: url };
    return url;
  }
  public get hasQrCode(): boolean {
    return !!this.renderedImageUrl;
  }
}

Serializer.addClass(
  "qrcode",
  [
    { name: "text:text", serializationProperty: "locText" },
    { name: "qrSize:number", default: 200, minValue: 1 },
    { name: "altText", serializationProperty: "locAltText" },
    { name: "version:number", default: 0, minValue: 0, maxValue: 40, visible: false },
    { name: "errorCorrection", default: "M", choices: ["L", "M", "Q", "H"], visible: false },
    { name: "margin:number", default: 4, minValue: 0, visible: false },
  ],
  function () {
    return new QuestionQrCodeModel("");
  },
  "nonvalue"
);

QuestionFactory.Instance.registerQuestion("qrcode", (name) => {
  return new QuestionQrCodeModel(name);
}, false);
