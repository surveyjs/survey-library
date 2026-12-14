import { QuestionNonValue } from "./questionnonvalue";
import { Serializer } from "./jsonobject";
import { property } from "./decorators";
import { QuestionFactory } from "./questionfactory";
import { ConsoleWarnings } from "./console-warnings";
import { createQrCodeSvgDataUrl } from "./utils/qrcode";

export class QuestionQrCodeModel extends QuestionNonValue {
  private imageUrlCache: { text: string, size: number, url: string };

  public getType(): string {
    return "qrcode";
  }
  @property({ localizable: true }) text: string;
  @property() qrSize: number;
  @property({ localizable: true }) altText: string;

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
  public get renderedImageUrl(): string {
    const text = this.renderedText;
    const size = this.renderedSize;
    const cache = this.imageUrlCache;
    if (!!cache && cache.text === text && cache.size === size) return cache.url;
    const url = createQrCodeSvgDataUrl(text, { size: size });
    if (!url && !!text) {
      ConsoleWarnings.warn("The QR code of the question \"" + this.name + "\" cannot hold " + text.length + " characters. Shorten the text.");
    }
    this.imageUrlCache = { text: text, size: size, url: url };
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
  ],
  function () {
    return new QuestionQrCodeModel("");
  },
  "nonvalue"
);

QuestionFactory.Instance.registerQuestion("qrcode", (name) => {
  return new QuestionQrCodeModel(name);
});
