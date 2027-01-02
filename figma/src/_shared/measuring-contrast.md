## Measuring contrast

Never estimate a contrast ratio by eye. Compute it from the real color values, or write "Not tested" and why. Run the steps below in a tool that calculates when you have one: a short script counts. With no such tool, work through the steps yourself and mark the ratios "computed by hand, not machine-checked".

1. Take the color of the text or icon and the color directly behind it, from the layers (in Make: from the code): the fill of the nearest layer that is actually drawn behind it, which is not always the parent frame. Use the screenshot to confirm what is behind it. When nothing is drawn behind it, as for a ghost button on a component page, write "Not tested: depends on the surface it is placed on".
2. Blend a translucent color over what is behind it first, for each channel: `result = alpha × color + (1 − alpha) × behind`. Alpha is the fill opacity times the opacity of the layer and of each parent that lies between it and the background. A translucent parent that holds both the text and its background fades both: blend each of the two over what is behind that parent. Black at 60% over white gives #666666.
3. For each color take R, G and B as numbers from 0 to 1. For each channel `c`: `c / 12.92` when `c ≤ 0.04045`, otherwise `((c + 0.055) / 1.055) ^ 2.4`. Then `L = 0.2126 × R + 0.7152 × G + 0.0722 × B`.
4. `ratio = (L of the lighter color + 0.05) / (L of the darker color + 0.05)`. Report two decimals and never round up: 4.47:1 does not reach 4.5:1.
5. Check the tool, or your own arithmetic, once before you rely on it: #767676 on #FFFFFF is 4.54:1, #777777 on #FFFFFF is 4.47:1, and #666666 on #FFFFFF is 5.74:1.

What WCAG 2.2 AA needs:

| What | Needs |
|---|---|
| Text | 4.5:1 |
| Large text: 24 px or more, or 18.66 px or more and bold (font weight 700, the value of bold in CSS, or more) | 3:1 |
| Icons, control borders, focus indicators and other graphics people must see to use the screen | 3:1 |

- Text over an image, a gradient, a blur or a blend mode has no single background. For a gradient, measure against each stop and report the lowest. For the others write "Not tested: no single background color", say what is seen behind the text as a risk, and recommend a check on the built screen.
- When colors come from variables with modes (light and dark, brands), measure each mode and name it.
- A focus indicator can be measured only where a focus state is drawn.
- Disabled controls, logos and pure decoration have no contrast requirement. Say that you left them out.
- Say in one line how the numbers were produced: where the colors came from (the layer fills, the variable values or the code) and what did the arithmetic, as in "Contrast computed by script from the layer fills with the WCAG formula." or "Contrast computed by hand from the layer fills, not machine-checked."
