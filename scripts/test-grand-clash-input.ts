import assert from "node:assert/strict";
import { DEFAULT_SETTINGS, GrandClashInputManager } from "../src/grand-clash/engine/input";
import { INPUT_BITS } from "../src/grand-clash/types";

// Minimal browser stand-ins exercise the event lifecycle without a DOM dependency.
class ElementStub { isContentEditable = false; }
class InputStub extends ElementStub {}
class TextareaStub extends ElementStub {}
class SelectStub extends ElementStub {}
const browser = new EventTarget();
Object.assign(globalThis, {
  window: browser,
  HTMLElement: ElementStub,
  HTMLInputElement: InputStub,
  HTMLTextAreaElement: TextareaStub,
  HTMLSelectElement: SelectStub,
});

function key(type: "keydown" | "keyup", code: string, repeat = false): Event {
  const event = new Event(type, { cancelable: true });
  Object.defineProperties(event, { code: { value: code }, repeat: { value: repeat } });
  browser.dispatchEvent(event);
  return event;
}

const manager = new GrandClashInputManager(() => DEFAULT_SETTINGS);
let pauses = 0;
manager.onPauseToggle = () => pauses++;
manager.attach();
assert.equal(key("keydown", "Space").defaultPrevented, true);
assert.ok(manager.samplePlayerInput(0).buttons & INPUT_BITS.JUMP);
key("keyup", "Space");
assert.equal(manager.samplePlayerInput(0).buttons & INPUT_BITS.JUMP, 0);
key("keydown", "Escape");
key("keydown", "Escape", true);
assert.equal(pauses, 1, "holding Escape must not repeatedly toggle pause");
key("keydown", "KeyA");
manager.touch = { buttons: INPUT_BITS.LIGHT, aimX: 20, aimY: 30 };
browser.dispatchEvent(new Event("blur"));
assert.equal(manager.samplePlayerInput(0).buttons, 0, "blur must clear held input");
manager.touch.buttons = INPUT_BITS.LIGHT;
manager.detach();
assert.equal(manager.samplePlayerInput(0).buttons, 0, "detach must clear touch input");
console.log("Grand Clash input lifecycle tests passed.");
