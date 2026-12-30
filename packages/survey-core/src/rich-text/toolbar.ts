import { Action } from "../actions/action";
import { ActionContainer } from "../actions/container";
import { getLocaleString } from "../surveyStrings";
import { IElementIdOwner } from "../survey-id-generator";

export interface IRichTextLinkPreviewHost {
  copyLink(): void;
  editLink(): void;
  deleteLink(): void;
  keepSelection(event: any): void;
  aimLinkPopup(event: any): void;
}

export type RichTextCommand = "bold" | "italic" | "underline" | "strikeThrough" | "createLink" | "insertUnorderedList" | "insertOrderedList" | "removeFormat";

export interface IRichTextToolbarHost {
  run(command: RichTextCommand): void;
  keepSelection(event: any): void;
}

export function createRichTextToolbar(host: IRichTextToolbarHost, mode: "inline" | "block", locale?: string, elementIdOwner?: IElementIdOwner): ActionContainer {
  const toolbar = new ActionContainer();
  const actions = [
    button(host, "rich-text-bold", "richTextBold", "bold", locale),
    button(host, "rich-text-italic", "richTextItalic", "italic", locale),
    button(host, "rich-text-underline", "richTextUnderline", "underline", locale),
    button(host, "rich-text-strikethrough", "richTextStrikethrough", "strikeThrough", locale),
    button(host, "rich-text-link", "richTextLink", "createLink", locale),
    button(host, "rich-text-list-bulleted", "richTextBulletedList", "insertUnorderedList", locale),
    button(host, "rich-text-list-numbered", "richTextNumberedList", "insertOrderedList", locale),
    button(host, "rich-text-clear", "richTextClearFormatting", "removeFormat", locale)
  ];
  actions[5].visible = mode === "block";
  actions[6].visible = mode === "block";
  // Not locOwner: the titles are set as plain text in the current locale.
  toolbar.elementIdOwner = elementIdOwner;
  toolbar.actions = actions;
  applyRichTextToolbarChrome(toolbar, "floating");
  return toolbar;
}

// Both toolbars use x-small buttons and the 16px icons. Floating buttons are tertiary; the static footer uses tertiary-muted.
export function applyRichTextToolbarChrome(toolbar: ActionContainer, chrome: "floating" | "static"): void {
  const floating = chrome === "floating";
  const size = 16;
  toolbar.sizeMode = "small";
  toolbar.setActionsAppearance({ style: "neutral", mode: floating ? "tertiary" : "tertiary-muted", size: floating ? "x-small" : "x-small" });
  for (let i = 0; i < toolbar.actions.length; i++) {
    const action = toolbar.actions[i];
    if (!action.iconName) continue;
    action.iconName = String(action.iconName).replace(/-\d+x\d+$/, "-" + size + "x" + size);
    action.iconSize = size;
  }
}

// Hovering a link. Copy, the address, edit, delete. Edit is the link button's dropdown.
export function createRichTextLinkPreview(host: IRichTextLinkPreviewHost, locale?: string, elementIdOwner?: IElementIdOwner): ActionContainer {
  const preview = new ActionContainer();
  const copy = getLocaleString("richTextCopyLink", locale);
  const edit = getLocaleString("richTextEditLink", locale);
  const remove = getLocaleString("richTextRemoveLink", locale);
  // The same owner as in the toolbar: both can be on the page at once.
  preview.elementIdOwner = elementIdOwner;
  preview.actions = [
    iconButton(host, "rich-text-link-copy", copy, "icon-copy-16x16", () => host.copyLink(), false),
    new Action({
      id: "rich-text-link-preview-url",
      title: "",
      showTitle: true,
      css: "sd-rich-text__link-preview-url",
      disableTabStop: true,
      // The address is a label. Copy, edit and delete are the buttons beside it.
      action: (): void => undefined,
      onMouseDown: (event: any) => host.keepSelection(event)
    }),
    iconButton(host, "rich-text-link-edit", edit, "icon-edit-16x16", () => host.editLink(), true),
    iconButton(host, "rich-text-link-delete", remove, "icon-delete-16x16", () => host.deleteLink(), false)
  ];
  applyRichTextToolbarChrome(preview, "floating");
  return preview;
}

function iconButton(host: IRichTextLinkPreviewHost, id: string, label: string, iconName: string, action: () => void, aimsPopup: boolean): Action {
  return new Action({
    id: id,
    title: label,
    ariaLabel: label,
    iconName: iconName,
    iconSize: 16,
    showTitle: false,
    action: action,
    onMouseDown: (event: any) => {
      if (aimsPopup) host.aimLinkPopup(event);
      else host.keepSelection(event);
    }
  });
}

function button(host: IRichTextToolbarHost, id: string, labelKey: string, command: RichTextCommand, locale?: string): Action {
  const label = getLocaleString(labelKey, locale);
  return new Action({
    id: id,
    title: label,
    ariaLabel: label,
    iconName: "icon-" + id + "-16x16",
    iconSize: 16,
    showTitle: false,
    action: () => host.run(command),
    onMouseDown: (event: any) => host.keepSelection(event)
  });
}
