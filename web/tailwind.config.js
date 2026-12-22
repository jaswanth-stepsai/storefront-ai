module.exports = {
  presets: [require("@medusajs/ui-preset")],
  content: ["./app/(console)/**/*.{ts,tsx}", "./components/console/**/*.{ts,tsx}", "./admin/**/*.{ts,tsx}", "./node_modules/@medusajs/ui/dist/**/*.{js,mjs}"],
  darkMode: "class",
};
