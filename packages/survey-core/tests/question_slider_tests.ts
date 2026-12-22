import { QuestionSliderModel, SliderLabelItemValue } from "../src/question_slider";
import { SurveyModel } from "../src/survey";

import { describe, test, expect } from "vitest";
describe("question slider", () => {
  test("check value", () => {
    var json = {
      elements: [
        {
          type: "slider",
          name: "q1",
          sliderType: "single"
        },
      ],
    };
    const survey = new SurveyModel(json);
    const q1 = <QuestionSliderModel>survey.getQuestionByName("q1");
    expect(q1.value).toBeUndefined();

    q1.value = 50;
    expect(survey.data).toEqual({ q1: 50 });
  });

  test("check value: range", () => {
    var json = {
      elements: [
        {
          type: "slider",
          name: "q1",
          sliderType: "range"
        },
      ],
    };
    const survey = new SurveyModel(json);
    const q1 = <QuestionSliderModel>survey.getQuestionByName("q1");
    expect([...(q1.value)]).toEqual([]);

    q1.value = [20, 40];
    expect(survey.data).toEqual({ q1: [20, 40] });
  });

  test("check getType", () => {
    var json = {
      elements: [
        {
          type: "slider",
          sliderType: "single",
          name: "q1",
        },
      ],
    };
    const survey = new SurveyModel(json);
    const q1 = <QuestionSliderModel>survey.getQuestionByName("q1");
    expect(q1.getType()).toBe("slider");
  });

  test("check defaultValue: single", () => {
    var json = {
      elements: [
        {
          type: "slider",
          sliderType: "single",
          name: "q1",
          defaultValue: 50
        },
      ],
    };
    const survey = new SurveyModel(json);
    expect(survey.data).toEqual({ q1: 50 });
  });

  test("check defaultValue: range", () => {
    var json = {
      elements: [
        {
          type: "slider",
          sliderType: "range",
          name: "q1",
          defaultValue: [20, 40]
        },
      ],
    };
    const survey = new SurveyModel(json);
    expect(survey.data).toEqual({ q1: [20, 40] });
  });

  test("check css", () => {
    var json = {
      elements: [
        {
          type: "slider",
          sliderType: "range",
          name: "q1",
        },
      ],
    };
    const survey = new SurveyModel(json);
    const q1 = <QuestionSliderModel>survey.getQuestionByName("q1");
    expect(q1.rootCss).toEqual("sd-slider");
    q1.tooltipVisibility = "always";
    expect(q1.rootCss).toEqual("sd-slider sd-slider--tooltips-always-mode");
    q1.tooltipVisibility = "never";
    expect(q1.rootCss).toEqual("sd-slider");
  });

  // test("segmentCount", () => {
  //   var json = {
  //     elements: [
  //       {
  //         type: "slider",
  //         sliderType: "range",
  //         name: "q1",
  //         segmentCount: 5,
  //         min: 0,
  //         max: 100,
  //         step: 10
  //       },
  //     ],
  //   };
  //   const survey = new SurveyModel(json);
  //   const q1 = <QuestionSliderModel>survey.getQuestionByName("q1");
  //   expect(q1.segmentCount).toEqual(5);
  //   expect(q1.step).toEqual(20);
  //   q1.segmentCount = null;
  //   expect(q1.segmentCount).toEqual(null);
  //   expect(q1.step).toEqual(10);
  // });

  test("step", () => {
    let json:any = {
      elements: [
        {
          type: "slider",
          sliderType: "range",
          name: "q1"
        },
      ],
    };
    let survey = new SurveyModel(json);
    let q1 = <QuestionSliderModel>survey.getQuestionByName("q1");
    expect(q1.step).toEqual(1);

    json = {
      elements: [
        {
          type: "slider",
          sliderType: "range",
          name: "q1",
          min: 100,
          max: 200,
          step: 10
        },
      ],
    };
    survey = new SurveyModel(json);
    q1 = <QuestionSliderModel>survey.getQuestionByName("q1");

    expect(q1.step).toEqual(10);
  });

  test("labelCount", () => {
    let json:any = {
      elements: [
        {
          type: "slider",
          sliderType: "range",
          name: "q1"
        },
      ],
    };
    let survey = new SurveyModel(json);
    let q1 = <QuestionSliderModel>survey.getQuestionByName("q1");
    expect(q1.labelCount, "default labelCount").toBe(-1);
    expect(q1.renderedLabelCount, "default renderedLabelCount").toBe(6);

    json = {
      elements: [
        {
          type: "slider",
          sliderType: "range",
          name: "q1",
          min: 0,
          max: 100,
          customLabels: [{}, {}, {}]
        },
      ],
    };
    survey = new SurveyModel(json);
    q1 = <QuestionSliderModel>survey.getQuestionByName("q1");
    expect(q1.renderedLabelCount).toEqual(3);
  });

  test("customLabels", () => {
    let json:any = {
      elements: [
        {
          type: "slider",
          sliderType: "range",
          name: "q1",
          // segmentCount: 5,
          step: 20,
          "customLabels": [
            {
              "value": 0,
              "text": "Left"
            },
            {
              "value": 50,
              "text": "Middle"
            },
            {
              "value": 100,
              "text": "Right"
            }
          ]
        },
      ],
    };

    let survey = new SurveyModel(json);
    let q1 = <QuestionSliderModel>survey.getQuestionByName("q1");
    expect(q1.customLabels[0].value).toEqual(0);
    expect(q1.customLabels[1].value).toEqual(50);
    expect(q1.customLabels[2].value).toEqual(100);

    expect(q1.labelCount).toEqual(q1.customLabels.length);
    expect(q1.step).toEqual(20);
  });

  test("sliderType", () => {
    let json:any = {
      elements: [
        {
          type: "slider",
          sliderType: "range",
          name: "q1",
        },
        {
          type: "slider",
          name: "q2"
        },
      ],
    };
    let survey = new SurveyModel(json);
    let q1 = <QuestionSliderModel>survey.getQuestionByName("q1");
    let q2 = <QuestionSliderModel>survey.getQuestionByName("q2");
    expect(q1.sliderType).toEqual("range");
    expect(q2.sliderType).toEqual("single");
  });

  test("showLabels", () => {
    let json:any = {
      elements: [
        {
          type: "slider",
          sliderType: "range",
          name: "q1",
        }
      ],
    };
    let survey = new SurveyModel(json);
    let q1 = <QuestionSliderModel>survey.getQuestionByName("q1");
    expect(q1.showLabels).toEqual(true);
  });

  test("renderedMaxRangeLength", () => {
    let json:any = {
      elements: [
        {
          type: "slider",
          sliderType: "range",
          name: "q1",
          min: -50,
          max: 50
        }
      ],
    };
    let survey = new SurveyModel(json);
    let q1 = <QuestionSliderModel>survey.getQuestionByName("q1");
    expect(q1.renderedMaxRangeLength).toEqual(100);

    q1.maxRangeLength = 50;
    expect(q1.renderedMaxRangeLength).toEqual(50);
  });

  test("renderedMinRangeLength", () => {
    let json:any = {
      elements: [
        {
          type: "slider",
          sliderType: "range",
          name: "q1",
          step: 10
        }
      ],
    };
    let survey = new SurveyModel(json);
    let q1 = <QuestionSliderModel>survey.getQuestionByName("q1");
    expect(q1.renderedMinRangeLength).toEqual(10);

    q1.minRangeLength = 20;
    expect(q1.renderedMinRangeLength).toEqual(20);
  });

  test("ensureMaxRangeBorders", () => {
    let json:any = {
      elements: [
        {
          type: "slider",
          sliderType: "range",
          name: "q1",
          maxRangeLength: 50,
          defaultValue: [10, 60, 110],
          min: 0,
          max: 120
        }
      ]
    };
    let survey = new SurveyModel(json);
    let q1 = <QuestionSliderModel>survey.getQuestionByName("q1");

    let newValue = 11;
    let inputNumber = 0;
    newValue = q1.ensureMaxRangeBorders(newValue, inputNumber);
    expect(newValue).toEqual(11);
    newValue = 9;
    newValue = q1.ensureMaxRangeBorders(newValue, inputNumber);
    expect(newValue).toEqual(10);

    newValue = 59;
    inputNumber = 1;
    newValue = q1.ensureMaxRangeBorders(newValue, inputNumber);
    expect(newValue).toEqual(60);
    newValue = 61;
    newValue = q1.ensureMaxRangeBorders(newValue, inputNumber);
    expect(newValue).toEqual(60);

    newValue = 109;
    inputNumber = 2;
    newValue = q1.ensureMaxRangeBorders(newValue, inputNumber);
    expect(newValue).toEqual(109);
    newValue = 111;
    newValue = q1.ensureMaxRangeBorders(newValue, inputNumber);
    expect(newValue).toEqual(110);
  });

  test("ensureMaxRangeBorders - allowSwap", () => {
    let json:any = {
      elements: [
        {
          type: "slider",
          sliderType: "range",
          name: "q1",
          maxRangeLength: 10
        }
      ]
    };
    let survey = new SurveyModel(json);
    let q1 = <QuestionSliderModel>survey.getQuestionByName("q1");
    q1.value = [30, 20];

    let newValue = 31;
    let inputNumber = 0;
    newValue = q1.ensureMaxRangeBorders(newValue, inputNumber);
    expect(newValue).toEqual(30);
  });

  test("ensureMinRangeBorders", () => {
    let json:any = {
      elements: [
        {
          type: "slider",
          sliderType: "range",
          name: "q1",
          minRangeLength: 10,
          defaultValue: [30, 40, 50]
        }
      ]
    };
    let survey = new SurveyModel(json);
    let q1 = <QuestionSliderModel>survey.getQuestionByName("q1");

    let newValue = 29;
    let inputNumber = 0;
    newValue = q1.ensureMinRangeBorders(newValue, inputNumber);
    expect(newValue).toEqual(29);
    newValue = 31;
    newValue = q1.ensureMinRangeBorders(newValue, inputNumber);
    expect(newValue).toEqual(30);

    newValue = 39;
    inputNumber = 1;
    newValue = q1.ensureMinRangeBorders(newValue, inputNumber);
    expect(newValue).toEqual(40);
    newValue = 41;
    newValue = q1.ensureMinRangeBorders(newValue, inputNumber);
    expect(newValue).toEqual(40);

    newValue = 49;
    inputNumber = 2;
    newValue = q1.ensureMinRangeBorders(newValue, inputNumber);
    expect(newValue).toEqual(50);
    newValue = 51;
    newValue = q1.ensureMinRangeBorders(newValue, inputNumber);
    expect(newValue).toEqual(51);
  });

  test("ensureMinRangeBorders - allowSwap:false", () => {
    const q1 = new QuestionSliderModel("q1");
    q1.sliderType = "range";
    q1.allowSwap = false;
    q1.value = [10, 20, 30];

    let newValue = q1.ensureMinRangeBorders(31, 1);
    expect(newValue, "can't cross next value").toEqual(20);

    newValue = q1.ensureMinRangeBorders(10, 1);
    expect(newValue, "can't cross prev value").toEqual(20);

    newValue = q1.ensureMinRangeBorders(31, 2);
    expect(newValue, "valid change").toEqual(31);
  });

  test("renderedValue", () => {
    let json:any = {
      elements: [
        {
          type: "slider",
          sliderType: "range",
          name: "q1",
        }
      ]
    };
    let survey = new SurveyModel(json);
    let q1 = <QuestionSliderModel>survey.getQuestionByName("q1");
    expect([...(q1.renderedValue)], "renderedValue with indeterminate state").toEqual([0, 100]);
    q1.maxRangeLength = 20;
    expect([...(q1.renderedValue)], "renderedValue doesn't break maxRangeLength with indeterminate state").toEqual([40, 60]);
  });

  test("renderedValue: sliderType = 'single'", () => {
    const q1 = new QuestionSliderModel("q1");
    q1.sliderType = "single";
    q1.value = [40];
    const renderedValue = q1.renderedValue;
    expect(renderedValue[0]).toBe(40);
    renderedValue[0] = 100;
    expect(q1.value).toEqual([40]);
  });

  test("renderedValue and maxRangeLength", () => {
    let json:any = {
      elements: [
        {
          type: "slider",
          sliderType: "range",
          name: "q1",
          minRangeLength: 20,
          maxRangeLength: 100,
          min: -100,
          max: 100
        }
      ]
    };
    let survey = new SurveyModel(json);
    let q1 = <QuestionSliderModel>survey.getQuestionByName("q1");
    let renderedValue = q1.renderedValue;
    expect([...(renderedValue)]).toEqual([-50, 50]);

    q1.min = -100;
    q1.max = -40;
    q1.maxRangeLength = 20;
    renderedValue = q1.renderedValue;
    expect([...(renderedValue)]).toEqual([-80, -60]);

    q1.max = 100;
    q1.min = 0;
    q1.maxRangeLength = 20;
    renderedValue = q1.renderedValue;
    expect([...(renderedValue)]).toEqual([40, 60]);

    q1.step = 10;
    q1.minRangeLength = 20;
    q1.maxRangeLength = 50;
    expect([...(q1.renderedValue)]).toEqual([30, 80]);
  });

  test("autoGenerate", () => {
    let json:any = {
      elements: [
        {
          type: "slider",
          sliderType: "range",
          name: "q1",
          customLabels: [{
            text: "middle",
            value: "50"
          }]
        }
      ]
    };
    let survey = new SurveyModel(json);
    let q1 = <QuestionSliderModel>survey.getQuestionByName("q1");
    expect(q1.autoGenerate).toBe(false);
    expect(q1.labelCount).toEqual(1);
    q1.autoGenerate = true;
    expect(q1.autoGenerate).toBe(true);
    expect(q1.labelCount).toEqual(-1);
  });

  test("getPercent", () => {
    const q1 = new QuestionSliderModel("q1");
    expect(q1.getPercent(50)).toEqual(50);
    q1.min = 0;
    q1.max = 200;
    expect(q1.getPercent(50)).toEqual(25);
  });

  test("getTrackPercentLeft and getTrackPercentRight", () => {
    let q1 = new QuestionSliderModel("q1");
    q1.sliderType = "single";
    q1.value = 75;

    expect(q1.getTrackPercentLeft(), "percent left is correct when single default value").toEqual(0);
    expect(q1.getTrackPercentRight(), "percent right is correct when single default value").toEqual(25);

    q1.min = 50;
    expect(q1.getTrackPercentLeft()).toEqual(0);
    expect(q1.getTrackPercentRight()).toEqual(50);

    q1.value = 50;
    q1.min = -100;
    expect(q1.getTrackPercentLeft()).toEqual(50);
    expect(q1.getTrackPercentRight()).toEqual(25);

    q1.value = -50;
    expect(q1.getTrackPercentLeft(), "percent left is correct when single value is negative").toEqual(25);
    expect(q1.getTrackPercentRight(), "percent right is correct when single value is negative").toEqual(50);

    q1.value = -75;
    q1.max = -50;
    expect(q1.getTrackPercentLeft()).toEqual(50);
    expect(q1.getTrackPercentRight()).toEqual(0);

    q1.sliderType = "range";
    q1.max = 100;
    q1.min = 0;
    q1.value = [20, 80];
    expect(q1.getTrackPercentLeft()).toEqual(20);
    expect(q1.getTrackPercentRight()).toEqual(20);

    q1.min = 10;
    q1.max = 110;
    q1.value = [35, 85];
    expect(q1.getTrackPercentLeft()).toEqual(25);
    expect(q1.getTrackPercentRight()).toEqual(25);

    q1.min = -100;
    q1.max = 100;
    q1.value = [0, 50];
    expect(q1.getTrackPercentLeft()).toEqual(50);
    expect(q1.getTrackPercentRight()).toEqual(25);

    q1.min = -100;
    q1.max = 100;
    q1.value = [-50, 0];
    expect(q1.getTrackPercentLeft()).toEqual(25);
    expect(q1.getTrackPercentRight()).toEqual(50);

    q1.min = -100;
    q1.max = 100;
    q1.value = [-50, 50];
    expect(q1.getTrackPercentLeft()).toEqual(25);
    expect(q1.getTrackPercentRight()).toEqual(25);

    q1.max = -10;
    q1.min = -110;
    q1.value = [-85, -35];
    expect(q1.getTrackPercentLeft()).toEqual(25);
    expect(q1.getTrackPercentRight()).toEqual(25);

    q1.min = -100;
    q1.max = 0;
    q1.value = [-80, -20];
    expect(q1.getTrackPercentLeft()).toEqual(20);
    expect(q1.getTrackPercentRight()).toEqual(20);
  });

  test("renderedValue return correct initial value with negative scale", () => {
    const q1 = new QuestionSliderModel("q1");
    q1.sliderType = "single";
    q1.min = -100;
    q1.max = -10;
    expect([...(q1.renderedValue)]).toEqual([-10]);

    q1.max = 100;
    expect([...(q1.renderedValue)]).toEqual([0]);

    q1.min = 10;
    expect([...(q1.renderedValue)]).toEqual([10]);
  });

  test("getClosestToStepValue", () => {
    const q1 = new QuestionSliderModel("q1");
    q1.sliderType = "single";

    // q1.segmentCount = null;
    q1.min = 10;
    q1.max = 100;
    q1.step = 18;
    expect(q1.getClosestToStepValue(9.9)).toEqual(10);
    expect(q1.getClosestToStepValue(10)).toEqual(10);
    expect(q1.getClosestToStepValue(60)).toEqual(64);
    expect(q1.getClosestToStepValue(100)).toEqual(100);
    expect(q1.getClosestToStepValue(100.1)).toEqual(100);

    // q1.segmentCount = null;
    q1.min = -100;
    q1.max = -10;
    q1.step = 18;
    expect(q1.getClosestToStepValue(-10)).toEqual(-10);
    expect(q1.getClosestToStepValue(-20)).toEqual(-28);
    expect(q1.getClosestToStepValue(-100)).toEqual(-100);

    // q1.segmentCount = null;
    q1.min = -90;
    q1.max = 90;
    q1.step = 18;
    expect(q1.getClosestToStepValue(-90)).toEqual(-90);
    expect(q1.getClosestToStepValue(-10)).toEqual(-18);
    expect(q1.getClosestToStepValue(0)).toEqual(0);
    expect(q1.getClosestToStepValue(10)).toEqual(18);
    expect(q1.getClosestToStepValue(90)).toEqual(90);
  });

  test("min>max", () => {
    const q1 = new QuestionSliderModel("q1");
    q1.sliderType = "single";
    q1.min = 90;
    q1.max = 10;

    expect(q1.min, "min is set").toEqual(90);
    expect(q1.max, "max < min is set to min + step").toEqual(91);

    q1.min = 90;
    q1.max = 90;
    expect(q1.max, "max = min is set to min + step").toEqual(91);
  });

  test("allowClear", () => {
    let json:any = {
      elements: [
        {
          type: "slider",
          sliderType: "range",
          name: "q1",
          allowClear: true
        }
      ]
    };
    let survey = new SurveyModel(json);
    let q1 = <QuestionSliderModel>survey.getQuestionByName("q1");

    expect(q1.allowClear, "allowClear is set").toEqual(true);

    json = {
      elements: [
        {
          type: "slider",
          sliderType: "range",
          name: "q1"
        }
      ]
    };
    survey = new SurveyModel(json);
    q1 = <QuestionSliderModel>survey.getQuestionByName("q1");

    expect(q1.allowClear, "allowClear is false by default").toEqual(false);
  });

  test("tooltipVisibility", () => {
    let json:any = {
      elements: [
        {
          type: "slider",
          sliderType: "range",
          name: "q1",
        }
      ]
    };
    let survey = new SurveyModel(json);
    let q1 = <QuestionSliderModel>survey.getQuestionByName("q1");

    expect(q1.tooltipVisibility, "auto by default").toEqual("auto");
  });

  test("incorrect value shoudn't lead to js error", () => {
    let q1 = new QuestionSliderModel("q1");
    q1.sliderType = "range";
    q1.value = 10;
    expect([...(q1.renderedValue)]).toEqual([0, 100]);
  });

  test("getLabelPosition", () => {
    let q1 = new QuestionSliderModel("q1");
    expect(q1.renderedLabelCount).toBe(6);
    expect(q1.getLabelPosition(0)).toEqual(0);
    expect(q1.getLabelPosition(1)).toEqual(20);
  });

  test("setSliderValue", () => {
    let q1 = new QuestionSliderModel("q1");
    q1.sliderType = "single";
    q1.setSliderValue(50);
    expect(q1.value).toBe(50);
    q1.setSliderValue([50]);
    expect(q1.value).toBe(50);
    q1.setSliderValue([50, 60]);
    expect(q1.value).toBe(50);

    q1.sliderType = "range";
    q1.setSliderValue([50, 60]);
    expect(q1.value).toEqual([50, 60]);
  });

  test("sliderType='single' but defaultValue is array", () => {
    let q1 = new QuestionSliderModel("q1");
    q1.sliderType = "single";
    q1.defaultValue = [50, 60];
    expect([...(q1.renderedValue)], "rendered value is ok").toEqual([50]);
    expect(q1.value, "value is ok").toBe(50);
  });

  test("disable allowSwap when minRangeLength is set", () => {
    let q1 = new QuestionSliderModel("q1");
    q1.sliderType = "range";
    expect(q1.allowSwap, "default").toBe(true);
    q1.minRangeLength = 20;
    expect(q1.allowSwap, "disabled due to minRangeLength").toBe(false);
  });

  test("auto generated labels", () => {
    let q1 = new QuestionSliderModel("q1");
    (<any>q1.generatedLabels).customTag = "#1";
    expect(q1.generatedLabels.length, "generated labels #1").toBe(6);
    q1.max = 120;
    expect(q1.generatedLabels.length, "generated labels #2").toBe(6);
    expect((<any>q1.generatedLabels).customTag, "custom tag #2").toBe("#1");
    q1.autoGenerate = false;
    expect(q1.generatedLabels.length, "generated labels #3").toBe(6);
    expect((<any>q1.generatedLabels).customTag, "custom tag #3").toBe("#1");
    q1.autoGenerate = true;
    expect(q1.generatedLabels.length, "generated labels #4").toBe(6);
    expect((<any>q1.generatedLabels).customTag, "custom tag #4").toBe("#1");
  });

  test("formatNumber", () => {
    let q1 = new QuestionSliderModel("q1");
    q1.sliderType = "range";
    q1.max = 30;
    q1.step = 0.1;
    expect(q1.getTooltipValue(1)).toBe("30");
  });

  test("setNewValue", () => {
    let q1 = new QuestionSliderModel("q1");
    q1.sliderType = "single";
    q1.max = 100;
    q1.value = 110;
    expect([...(q1.renderedValue)]).toEqual([100]);
    expect(q1.value).toBe(100);
    expect(q1.isIndeterminate).toBe(false);
  });

  test("check valueName", () => {
    let json:any = {
      elements: [
        {
          type: "slider",
          sliderType: "single",
          name: "q1",
          valueName: "q2",
        },
        {
          type: "text",
          name: "q2"
        }
      ]
    };
    let survey = new SurveyModel(json);
    let q1 = <QuestionSliderModel>survey.getQuestionByName("q1");
    let q2 = <QuestionSliderModel>survey.getQuestionByName("q2");
    expect([...(q1.renderedValue)], "indeterminate state").toEqual([0]);
    expect(q1.isIndeterminate).toBe(true);
    q2.value = 110;
    expect(q1.value, "slider value respect max").toEqual(100);
    q2.value = -100;
    expect(q1.value, "slider value respect min").toEqual(0);
    expect(q1.isIndeterminate).toBe(false);
  });

  test("check if customLabels produces correct renderedLabels", () => {
    let q1 = new QuestionSliderModel("q1");
    q1.max = 1000;
    q1.autoGenerate = false;
    q1.customLabels = [new SliderLabelItemValue(500, "middle")];
    expect(q1.renderedLabels[0].text, "text is correct").toEqual("middle");
    expect(q1.renderedLabels[0].value, "value is correct").toEqual(500);
  });

  test("check if generated and custom labels correct when min and max are set", () => {
    let q1 = new QuestionSliderModel("q1");
    q1.min = 50;
    q1.max = 150;
    expect(q1.generatedLabels.map(l=>l.value), "generated label values are correct").toEqual([50, 70, 90, 110, 130, 150]);
    q1.autoGenerate = false;
    expect(q1.customLabels.map(l=>l.value), "custom label values are correct").toEqual([50, 70, 90, 110, 130, 150]);
  });

  test("check if autoGenerated labels correct when max is set", () => {
    let q1 = new QuestionSliderModel("q1");
    q1.max = 1000;
    expect(q1.renderedLabels[q1.renderedLabels.length - 1].value, "auto generated label values are correct").toBe(1000);
  });

  test("check labelFormat for autogenerated", () => {
    let q1 = new QuestionSliderModel("q1");
    q1.min = 50;
    q1.max = 100;
    q1.labelFormat = "{0} %";
    expect(q1.renderedLabels.map(l=>l.locText.renderedHtml), "labelFormat").toEqual(["50 %", "60 %", "70 %", "80 %", "90 %", "100 %"]);
  });

  test("check labelFormat for custom labels", () => {
    let q1 = new QuestionSliderModel("q1");
    q1.min = 50;
    q1.max = 100;
    q1.labelFormat = "{0} %";
    q1.autoGenerate = false;
    expect(q1.customLabels.map(l=>l.locText.textOrHtml), "labelFormat").toEqual(["50 %", "60 %", "70 %", "80 %", "90 %", "100 %"]);
    q1.labelFormat = "{0} $";
    expect(q1.customLabels.map(l=>l.locText.textOrHtml), "labelFormat").toEqual(["50 $", "60 $", "70 $", "80 $", "90 $", "100 $"]);
    q1.customLabels[1].value = 55;
    expect(q1.customLabels[1].locText.textOrHtml, "custom label value is correct").toBe("55 $");
  });

  test("labelFormat", () => {
    let json:any = {
      elements: [
        {
          "type": "slider",
          "sliderType": "single",
          "name": "q1",
          "customLabels": [
            {
              "value": 0,
              "text": "begin"
            },
            {
              "value": 50,
              "text": "50"
            },
            100
          ],
          "labelFormat": "{0}%"
        }
      ]
    };
    let survey = new SurveyModel(json);
    let q1 = <QuestionSliderModel>survey.getQuestionByName("q1");
    expect(q1.renderedLabels[0].locText.renderedHtml).toBe("begin");
    expect(q1.renderedLabels[1].locText.renderedHtml).toBe("50");
    expect(q1.renderedLabels[2].locText.renderedHtml).toBe("100%");
  });

  test("check labelCount=1 works correctly", () => {
    let q1 = new QuestionSliderModel("q1");
    q1.labelCount = 1;
    q1.autoGenerate = false;
    expect(q1.renderedLabels[0].value).toBe(0);
    expect(q1.renderedLabels[0].text).toBe("0");
  });

  test("check labelCount=0 works correctly", () => {
    let item = new SliderLabelItemValue(50);
    expect(item.value, "value #1").toBe(50);
    item = new SliderLabelItemValue("50");
    expect(item.value, "value #2").toBe(50);
    item.value = "dfdff";
    expect(item.value, "value #3").toBe(50);
    item = new SliderLabelItemValue("fdsdf");
    expect(item.value, "value #4").toBe(0);
  });

  test("check if renderedValue reacts to sliderType change", () => {
    let q1 = new QuestionSliderModel("q1");
    expect([...(q1.renderedValue)], "single renderedValue").toEqual([0]);
    q1.sliderType = "range";
    expect([...(q1.renderedValue)], "range renderedValue").toEqual([0, 100]);
  });

  test("setValueExpression", () => {
    let json:any = {
      "elements": [
        {
          "type": "slider",
          "name": "slider",
          "setValueExpression": "[{qMin}, {qMax}]",
          "sliderType": "range"
        },
        {
          "type": "text",
          "name": "qMin",
          "setValueExpression": "{slider[0]}",
        },
        {
          "type": "text",
          "name": "qMax",
          "setValueExpression": "{slider[1]}"
        }
      ]
    };
    let survey = new SurveyModel(json);
    let slider = <QuestionSliderModel>survey.getQuestionByName("slider");
    let qMin = <QuestionSliderModel>survey.getQuestionByName("qMin");
    let qMax = <QuestionSliderModel>survey.getQuestionByName("qMax");

    expect([...(slider.renderedValue)], "initial renderedValue").toEqual([0, 100]);
    expect([...(slider.value)], "initial value").toEqual([]);

    qMin.value = 20;
    expect([...(slider.renderedValue)], "set min renderedValue").toEqual([20, 100]);
    expect([...(slider.value)], "set min value").toEqual([20, 100]);

    qMax.value = 40;
    expect([...(slider.renderedValue)], "set max renderedValue").toEqual([20, 40]);
    expect([...(slider.value)], "set max value").toEqual([20, 40]);

    slider.value = [10, 80];
    expect(qMin.value, "min value from slider").toEqual(10);
    expect(qMax.value, "max value from slider").toEqual(80);
  });

  test("Preview", () => {
    let json:any = {
      "elements": [
        {
          "type": "slider",
          "name": "slider",
        },
      ]
    };
    let survey = new SurveyModel(json);
    survey.showPreview();
    let slider = <QuestionSliderModel>survey.getQuestionByName("slider");
    expect([...(slider.renderedValue)], "default value").toEqual([0]);

    slider["oldValue"] = [0];
    const event: any = { target: { value: 50 } };
    slider.handleOnChange(event, 0);
    expect([...(slider.renderedValue)], "the value doesn't changed").toEqual([0]);
  });

  test("itemValuePropertyChanged for labels inplace editing in Creator https://github.com/surveyjs/survey-creator/issues/7205", () => {
    let q1 = new QuestionSliderModel("q1");
    q1.labelCount = 1;
    const label1 = q1.generatedLabels[0];
    label1.text = "min";
    expect(q1.autoGenerate).toBe(false);
    expect(q1.customLabels[0].text).toBe("min");
    expect(q1.customLabels[0].value).toBe(0);

    let q2 = new QuestionSliderModel("q2");
    q2.labelCount = 1;
    const label2 = q2.generatedLabels[0];
    label2.text = "5";
    expect(q2.autoGenerate).toBe(false);
    expect(q2.customLabels[0].text).toBe("5");
    expect(q2.customLabels[0].value).toBe(5);
  });

  test("Check focusedThumb visibility on pointer vs keyboard interaction", () => {
    const q1 = new QuestionSliderModel("q1");
    q1.sliderType = "single";
    q1.step = 0;

    // Initially no focus
    expect(q1.focusedThumb).toBeFalsy();

    // Tab focus (onFocus) sets focusedThumb
    q1.handleOnFocus(0);
    expect(q1.focusedThumb).toBe(0);

    // Pointer down clears focus and blocks subsequent onFocus
    q1.handlePointerDown({ } as any);
    expect(q1.focusedThumb).toBeNull();

    // onFocus fired after pointer down is ignored
    q1.handleOnFocus(0);
    expect(q1.focusedThumb).toBeNull();

    // Blur resets the flag
    q1.handleOnBlur();
    expect(q1.focusedThumb).toBeNull();

    // After blur, Tab focus works again
    q1.handleOnFocus(0);
    expect(q1.focusedThumb).toBe(0);

    // KeyDown also re-enables focus and sets focusedThumb
    q1.handleOnBlur();
    q1.handlePointerDown({ } as any);
    q1.handleKeyDown({ } as any, 0);
    expect(q1.focusedThumb).toBe(0);

    // Pointer down while keyboard focus is active clears it
    q1.handleOnFocus(0);
    expect(q1.focusedThumb).toBe(0);
    q1.handlePointerDown({ } as any);
    expect(q1.focusedThumb).toBeNull();
  });

  test("Recalculate min/maxValueExpression when they are assigned at runtime, Bug#11798", () => {
    const survey = new SurveyModel({
      elements: [
        { type: "text", name: "n" },
        { type: "slider", name: "q" }
      ]
    });
    survey.setValue("n", 50);
    const q = <QuestionSliderModel>survey.getQuestionByName("q");
    expect(q.max, "the default max").toBe(100);
    expect(q.min, "the default min").toBe(0);

    q.maxValueExpression = "{n}";
    expect(q.max, "max is calculated on assignment").toBe(50);
    expect(q.renderedMax, "renderedMax is calculated on assignment").toBe(50);

    q.minValueExpression = "{n} - 40";
    expect(q.min, "min is calculated on assignment").toBe(10);
    expect(q.renderedMin, "renderedMin is calculated on assignment").toBe(10);

    survey.setValue("n", 60);
    expect(q.max, "max is calculated on a value change").toBe(60);
    expect(q.min, "min is calculated on a value change").toBe(20);
  });

  test.each(["data", "merge"])("A loaded slider value is checked against the max its expression gives, %s", (mode) => {
    const survey = new SurveyModel({
      elements: [
        { type: "slider", name: "s", maxValueExpression: "{a}" },
        { type: "text", name: "a" }
      ]
    });
    const data = { a: 200, s: 150 };
    if (mode === "data") {
      survey.data = data;
    } else {
      survey.mergeData(data);
    }
    expect(survey.getQuestionByName("s").value).toBe(150);
  });

  test("A change event is ignored unless preceded by pointerdown or keydown, Bug#11843", () => {
    const json = { elements: [{ type: "slider", name: "q1", defaultValue: 50 }] };
    const change = (val: number): any => ({ target: { value: String(val) } });

    // Keyboard gesture: keydown -> change -> keyup commits the value
    const survey1 = new SurveyModel(json);
    const q1 = <QuestionSliderModel>survey1.getQuestionByName("q1");
    q1.handleKeyDown(<any>{});
    q1.handleOnChange(change(30), 0);
    q1.handleKeyUp(<any>{});
    expect(q1.value, "keyboard gesture commits the value").toBe(30);

    // No gesture: an assistive technology or a test sets the input value and dispatches a change
    const survey2 = new SurveyModel(json);
    const q2 = <QuestionSliderModel>survey2.getQuestionByName("q1");
    q2.handleOnChange(change(30), 0);
    expect([...q2.renderedValue], "renderedValue follows a change without a gesture").toEqual([30]);
    expect(q2.value, "a change without a gesture commits the value").toBe(30);
    expect(survey2.getValue("q1"), "survey value is updated").toBe(30);

    q2.handleOnChange(change(41.4), 0);
    expect(q2.value, "the value is rounded to the step").toBe(41);
    q2.handleOnChange(<any>{ target: { value: "abc" } }, 0);
    expect(q2.value, "a non-numeric value is ignored").toBe(41);
    q2.readOnly = true;
    q2.handleOnChange(change(60), 0);
    expect(q2.value, "read-only question ignores the change").toBe(41);
  });

  test("A change without a gesture in a range slider, Bug#11843", () => {
    const survey = new SurveyModel({ elements: [{ type: "slider", name: "q1", sliderType: "range", defaultValue: [20, 60] }] });
    const q = <QuestionSliderModel>survey.getQuestionByName("q1");
    const change = (val: number): any => ({ target: { value: String(val) } });

    q.handleOnChange(change(70), 0);
    expect([...q.value], "thumbs are swapped and the value is sorted").toEqual([60, 70]);

    q.handleOnChange(change(60), 1);
    expect([...q.value], "thumbs closer than minRangeLength are rejected").toEqual([60, 70]);

    q.maxRangeLength = 30;
    q.handleOnChange(change(95), 1);
    expect([...q.value], "range longer than maxRangeLength is rejected").toEqual([60, 70]);
    q.handleOnChange(change(85), 1);
    expect([...q.value], "range within maxRangeLength is committed").toEqual([60, 85]);
  });

  test("The extra change Firefox raises after pointerup doesn't break the value, Bug#11843", () => {
    const survey = new SurveyModel({ elements: [{ type: "slider", name: "q1", defaultValue: 50 }] });
    const q = <QuestionSliderModel>survey.getQuestionByName("q1");
    const change = (val: number): any => ({ target: { value: String(val) } });
    q.afterRenderQuestionElement(<any>{ querySelector: () => ({ style: { setProperty: () => {} } }) });

    q.handlePointerDown(<any>{});
    q.handleOnChange(change(30.4), 0);
    q.handlePointerUp(<any>{ stopPropagation: () => {} });
    expect(q.value, "the drag is committed and rounded to the step").toBe(30);

    q.handleOnChange(change(30.4), 0);
    expect(q.value, "the extra change keeps the value").toBe(30);
    expect([...q.renderedValue], "the extra change keeps renderedValue").toEqual([30]);
  });

  test("Dragging a thumb of a range slider too close to another one reverts the value on pointerup", () => {
    const survey = new SurveyModel({ elements: [{ type: "slider", name: "q1", sliderType: "range", defaultValue: [20, 60] }] });
    const q = <QuestionSliderModel>survey.getQuestionByName("q1");
    const change = (val: number): any => ({ target: { value: String(val) } });
    q.afterRenderQuestionElement(<any>{ querySelector: () => ({ style: { setProperty: () => {} } }) });
    expect(q.allowSwap, "allowSwap is on by default").toBe(true);

    q.handlePointerDown(<any>{});
    q.handleOnChange(change(59.6), 0);
    expect([...q.renderedValue], "the thumb follows the pointer").toEqual([59.6, 60]);
    q.handlePointerUp(<any>{ stopPropagation: () => {} });
    expect([...q.value], "the value is reverted, the thumbs are closer than the step").toEqual([20, 60]);
    expect([...q.renderedValue], "renderedValue is reverted").toEqual([20, 60]);

    q.handleOnChange(change(59.6), 0);
    expect([...q.value], "the extra Firefox change keeps the reverted value").toEqual([20, 60]);

    q.handlePointerDown(<any>{});
    q.handleOnChange(change(40.3), 0);
    q.handlePointerUp(<any>{ stopPropagation: () => {} });
    expect([...q.value], "a valid drag after the revert is committed").toEqual([40, 60]);

    q.handlePointerDown(<any>{});
    q.handleOnChange(change(70.2), 0);
    q.handlePointerUp(<any>{ stopPropagation: () => {} });
    expect([...q.value], "thumbs are swapped on a drag").toEqual([60, 70]);
  });

  test("A slider with a fractional step stores exact values and reaches max", () => {
    const survey = new SurveyModel({ elements: [{ type: "slider", name: "q1", max: 0.6, step: 0.1 }] });
    const q = <QuestionSliderModel>survey.getQuestionByName("q1");

    q.setValueByClick(0.31);
    expect(q.value).toBe(0.3);
    expect(survey.runExpression("{q1} = 0.3")).toBe(true);

    q.step = 0.2;
    q.setValueByClick(0.6);
    expect(q.value).toBe(0.6);
  });

  test("Range slider thumbs with a fractional step can be exactly minRangeLength or maxRangeLength apart", () => {
    const survey = new SurveyModel({ elements: [{ type: "slider", name: "q1", sliderType: "range", max: 1, step: 0.1, defaultValue: [0.1, 0.3] }] });
    const q = <QuestionSliderModel>survey.getQuestionByName("q1");
    const change = (val: number): any => ({ target: { value: String(val) } });
    q.afterRenderQuestionElement(<any>{ querySelector: () => ({ style: { setProperty: () => {} } }) });

    q.handlePointerDown(<any>{});
    q.handleOnChange(change(0.2), 0);
    q.handlePointerUp(<any>{ stopPropagation: () => {} });
    expect([...q.value]).toEqual([0.2, 0.3]);

    q.maxRangeLength = 0.7;
    q.value = [0.1, 0.3];
    q.setValueByClick(0.8);
    expect([...q.value]).toEqual([0.1, 0.8]);
  });

  test("Range slider with a fractional min can span the full range when maxRangeLength is not set", () => {
    const survey = new SurveyModel({ elements: [{ type: "slider", name: "q1", sliderType: "range", min: 0.1, max: 0.3, step: 0.1, defaultValue: [0.2, 0.3] }] });
    const q = <QuestionSliderModel>survey.getQuestionByName("q1");
    q.afterRenderQuestionElement(<any>{ querySelector: () => ({ style: { setProperty: () => {} } }) });
    q.setValueByClick(0.1);
    expect([...q.value]).toEqual([0.1, 0.3]);
  });

  test("Keyboard gesture keeps a copy of the value it started with", () => {
    const survey = new SurveyModel({ elements: [{ type: "slider", name: "q1", sliderType: "range", defaultValue: [20, 60] }] });
    const q = <QuestionSliderModel>survey.getQuestionByName("q1");
    const change = (val: number): any => ({ target: { value: String(val) } });

    q.handleKeyDown(<any>{}, 0);
    q.handleOnChange(change(21), 0);
    expect([...<number[]>q["oldValue"]], "oldValue is not changed by the gesture").toEqual([20, 60]);
    q.handleKeyUp(<any>{});
    expect([...q.value], "the keyboard change is committed").toEqual([21, 60]);
  });

  test("The first and last labels are aligned inward so they stay within the question, Bug#12575", () => {
    const survey = new SurveyModel({ elements: [{ type: "slider", name: "q1", min: 0, max: 100,
      customLabels: [{ value: 0, text: "strongly disagree" }, { value: 50, text: "neutral" }, { value: 100, text: "strongly agree" }] }] });
    const q = <QuestionSliderModel>survey.getQuestionByName("q1");
    const [first, middle, last] = q.renderedLabels;

    expect(q.getLabelCss(first.locText), "the first label").toBe("sd-slider__label sd-slider__label--long sd-slider__label--first");
    expect(q.getLabelCss(middle.locText), "the middle label").toBe("sd-slider__label");
    expect(q.getLabelCss(last.locText), "the last label").toBe("sd-slider__label sd-slider__label--long sd-slider__label--last");

    expect(q.getLabelMaxWidth(first), "the first label takes up to the middle of the gap").toBe("25%");
    expect(q.getLabelMaxWidth(middle), "the middle label is centered").toBe("50%");
    expect(q.getLabelMaxWidth(last), "the last label takes up to the middle of the gap").toBe("25%");
  });

  test("The first and last labels are the lowest and highest values, not the first and last items, Bug#12575", () => {
    const survey = new SurveyModel({ elements: [{ type: "slider", name: "q1", min: 0, max: 100, customLabels: [100, 0] }] });
    const q = <QuestionSliderModel>survey.getQuestionByName("q1");
    const [high, low] = q.renderedLabels;

    expect(q.getLabelCss(low.locText)).toBe("sd-slider__label sd-slider__label--first");
    expect(q.getLabelCss(high.locText)).toBe("sd-slider__label sd-slider__label--last");
    expect(q.getLabelMaxWidth(low)).toBe("50%");
    expect(q.getLabelMaxWidth(high)).toBe("50%");
  });

  test("Labels away from the track ends stay centered on their ticks, Bug#12575", () => {
    const survey = new SurveyModel({ elements: [{ type: "slider", name: "q1", min: 0, max: 100,
      customLabels: [{ value: 20, text: "Disagree" }, { value: 50, text: "Neutral" }, { value: 80, text: "Agree" }] }] });
    const q = <QuestionSliderModel>survey.getQuestionByName("q1");
    const labels = q.renderedLabels;

    expect(labels.map(l => q.getLabelCss(l.locText))).toEqual(["sd-slider__label", "sd-slider__label", "sd-slider__label"]);
    expect(labels.map(l => q.getLabelMaxWidth(l))).toEqual(["30%", "30%", "30%"]);
  });

  test("Auto-generated end labels are aligned inward too, Bug#12575", () => {
    const survey = new SurveyModel({ elements: [{ type: "slider", name: "q1", min: 0, max: 100, labelCount: 5 }] });
    const q = <QuestionSliderModel>survey.getQuestionByName("q1");
    const labels = q.renderedLabels;

    expect(labels.map(l => q.getLabelCss(l.locText))).toEqual([
      "sd-slider__label sd-slider__label--first", "sd-slider__label", "sd-slider__label", "sd-slider__label", "sd-slider__label sd-slider__label--last"
    ]);
    expect(labels.map(l => q.getLabelMaxWidth(l))).toEqual(["12.5%", "25%", "25%", "25%", "12.5%"]);
  });
});
