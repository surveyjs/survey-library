import { registerMarkupTests } from "./helper";

// The dates are in 1990, so the current date never gets into the rendered calendar.
function openCalendar(survey: any, zoom?: string): void {
  const question = survey.getQuestionByName("name");
  question.popupModel.isVisible = true;
  if (!!zoom) {
    question.calendar.zoom = zoom;
  }
}
function getCalendarElement(): HTMLElement {
  return document.querySelector(".sv-popup.sv-datetimepicker-popup .sv-popup__container") as HTMLElement;
}

registerMarkupTests(
  [
    {
      name: "Date-time picker: Single Mode",
      json: {
        elements: [{ name: "name", type: "datetimepicker", titleLocation: "hidden" }]
      },
      snapshot: "datetimepicker-single",
    },
    {
      name: "Date-time picker: Single Mode with value and placeholder",
      json: {
        elements: [{ name: "name", type: "datetimepicker", defaultValue: "1990-03-15", placeholder: "Pick a date", titleLocation: "hidden" }]
      },
      snapshot: "datetimepicker-single-value",
    },
    {
      name: "Date-time picker: Range Mode",
      json: {
        elements: [{ name: "name", type: "datetimepicker", selectionMode: "range", defaultValue: ["1990-03-10", "1990-03-20"], rangeStartPlaceholder: "From", titleLocation: "hidden" }]
      },
      snapshot: "datetimepicker-range",
    },
    {
      name: "Date-time picker: Range with hidden captions",
      json: {
        elements: [{ name: "name", type: "datetimepicker", selectionMode: "range", showRangeLabels: false, rangeStartLabel: "Check-in", title: "Stay" }]
      },
      snapshot: "datetimepicker-range-captions-hidden",
    },
    {
      name: "Date-time picker: Read-only",
      json: {
        elements: [{ name: "name", type: "datetimepicker", readOnly: true, defaultValue: "1990-03-15", titleLocation: "hidden" }]
      },
      snapshot: "datetimepicker-readonly",
    },
    {
      name: "Date-time picker: Phone date and time tabs",
      json: {
        elements: [{ name: "name", type: "datetimepicker", pickerType: "dateTime", timePattern: "HH:MM", timeStep: 30, titleLocation: "hidden" }]
      },
      initSurvey: (survey) => {
        survey.setIsMobile(true);
        openCalendar(survey);
      },
      getElement: () => document.querySelector(".sv-popup.sv-datetimepicker-popup .sv-datetime__tabs") as HTMLElement,
      snapshot: "datetimepicker-phone-date-time-tabs",
      removeIds: true
    },
    {
      name: "Date-time picker: Phone time list with search",
      json: {
        elements: [{ name: "name", type: "datetimepicker", pickerType: "time", timePattern: "HH:MM", min: "09:00", max: "10:00", timeStep: 30, title: "Time" }]
      },
      initSurvey: (survey) => {
        survey.setIsMobile(true);
        openCalendar(survey);
      },
      getElement: getCalendarElement,
      snapshot: "datetimepicker-phone-time-list-search",
      removeIds: true,
      removeValues: true
    },
    {
      name: "Date-time picker: Phone date and time sheet",
      json: {
        elements: [{
          name: "name", type: "datetimepicker", pickerType: "dateTime", timePattern: "HH:MM", timeStep: 30,
          defaultValue: "1990-03-15T10:00", title: "Appointment", description: "Pick a day and an hour."
        }]
      },
      initSurvey: (survey) => {
        survey.setIsMobile(true);
        openCalendar(survey);
      },
      getElement: getCalendarElement,
      snapshot: "datetimepicker-phone-date-time-sheet",
      removeIds: true
    },
    {
      name: "Date-time picker: Time range with captions",
      json: {
        elements: [{ name: "name", type: "datetimepicker", pickerType: "time", selectionMode: "range", timePattern: "HH:MM", title: "Hours" }]
      },
      snapshot: "datetimepicker-time-range",
    },
    {
      name: "Date-time picker: Date and time range with captions",
      json: {
        elements: [{
          name: "name", type: "datetimepicker", pickerType: "dateTime", selectionMode: "range", timePattern: "HH:MM",
          defaultValue: ["1990-03-10T09:00", "1990-03-20T18:00"], title: "Trip"
        }]
      },
      snapshot: "datetimepicker-datetime-range",
    },
    {
      name: "Date-time picker: Calendar, day zoom",
      json: {
        elements: [{ name: "name", type: "datetimepicker", defaultValue: "1990-03-15", min: "1990-03-05", titleLocation: "hidden" }]
      },
      initSurvey: (survey) => openCalendar(survey),
      getElement: getCalendarElement,
      snapshot: "datetimepicker-calendar-day",
      removeIds: true
    },
    {
      name: "Date-time picker: Calendar, month zoom",
      json: {
        elements: [{ name: "name", type: "datetimepicker", defaultValue: "1990-03-15", max: "1990-10-31", titleLocation: "hidden" }]
      },
      initSurvey: (survey) => openCalendar(survey, "month"),
      getElement: getCalendarElement,
      snapshot: "datetimepicker-calendar-month",
      removeIds: true
    },
    {
      name: "Date-time picker: Calendar, year zoom",
      json: {
        elements: [{ name: "name", type: "datetimepicker", defaultValue: "1990-03-15", min: "1982-01-01", titleLocation: "hidden" }]
      },
      initSurvey: (survey) => openCalendar(survey, "year"),
      getElement: getCalendarElement,
      snapshot: "datetimepicker-calendar-year",
      removeIds: true
    },
    {
      name: "Date-time picker: Calendar, range",
      json: {
        elements: [{ name: "name", type: "datetimepicker", selectionMode: "range", defaultValue: ["1990-03-10", "1990-03-20"], titleLocation: "hidden" }]
      },
      initSurvey: (survey) => openCalendar(survey),
      getElement: getCalendarElement,
      snapshot: "datetimepicker-calendar-range",
      removeIds: true
    },
    {
      name: "Date-time picker: Calendar, range of one day",
      json: {
        elements: [{ name: "name", type: "datetimepicker", selectionMode: "range", defaultValue: ["1990-03-10", "1990-03-10"], titleLocation: "hidden" }]
      },
      initSurvey: (survey) => openCalendar(survey),
      getElement: getCalendarElement,
      snapshot: "datetimepicker-calendar-range-single",
      removeIds: true
    }
  ]
);
