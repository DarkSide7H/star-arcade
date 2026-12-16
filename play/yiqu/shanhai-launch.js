import {record} from "./ui.js";
window.addEventListener("yiqu:shanhai-finish",({detail})=>record("shanhai",detail.mode,detail.kills,detail.stars));
