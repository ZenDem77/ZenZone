const WEIGHTS = [0.2126, 0.7152, 0.0722];
const PURITY = 0.9;

export class Tint {
  static bytes(color) {
    const value = Number.parseInt(color.slice(1, 7), 16);
    return [value >> 16, (value >> 8) & 255, value & 255].map((part) => part / 255);
  }

  static linear(color) {
    return Tint.bytes(color).map((share) => (share <= 0.04045 ? share / 12.92 : ((share + 0.055) / 1.055) ** 2.4));
  }

  static scale(color, amount) {
    return color.map((part) => part * amount);
  }

  static css(linear) {
    const parts = linear.map((part) => (part <= 0.0031308 ? part * 12.92 : 1.055 * part ** (1 / 2.4) - 0.055));
    return `#${parts.map((part) => Math.round(part * 255).toString(16).padStart(2, '0')).join('')}`;
  }

  static vivid(color, brightness) {
    const parts = Tint.linear(color);
    const gray = Math.min(...parts) * PURITY;
    const pure = parts.map((part) => part - gray);
    const light = pure.reduce((sum, part, index) => sum + part * WEIGHTS[index], 0);
    return Tint.css(Tint.scale(pure, brightness / light).map((part) => Math.min(1, part)));
  }
}
