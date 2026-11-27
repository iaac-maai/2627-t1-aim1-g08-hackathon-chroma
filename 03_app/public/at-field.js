// "@" is already there in username boxes: nobody types it.
//   data-at="always"  a username only (sign-up): the "@" always shows
//   data-at="auto"    username OR email (log-in, forgot, find friends): the "@" shows while it looks like a username,
//                     and steps aside as soon as the text contains "@" (an email)
// A typed leading "@" is removed, so "@ana" and "ana" are the same.
for (const input of document.querySelectorAll("input[data-at]")) {
  const wrap = document.createElement("span"); wrap.className = "at-field";
  input.replaceWith(wrap);
  const at = Object.assign(document.createElement("span"), { className: "at-sign", textContent: "@", ariaHidden: "true" });
  wrap.append(at, input);
  const update = () => {
    if (input.value.startsWith("@")) input.value = input.value.slice(1);
    wrap.classList.toggle("is-email", input.dataset.at === "auto" && input.value.includes("@"));
  };
  input.addEventListener("input", update); update();
  at.addEventListener("click", () => input.focus());
}
