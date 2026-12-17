import { registerMarkupTest } from "./helper";

registerMarkupTest(
  {
    name: "Test QR Code question markup",
    json: {
      elements: [
        {
          "type": "qrcode",
          "name": "q1",
          "text": "https://surveyjs.io",
          "qrSize": 120,
          "altText": "Survey link"
        }
      ]
    },
    snapshot: "qrcode"
  }
);
registerMarkupTest(
  {
    name: "Test QR Code question empty",
    json: {
      elements: [
        {
          "type": "qrcode",
          "name": "q1"
        }
      ]
    },
    snapshot: "qrcode-empty"
  }
);
