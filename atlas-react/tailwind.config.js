/** @type {import('tailwindcss').Config} */
export default {
  content: ["./index.html", "./src/**/*.{js,jsx}"],
  // preflight унтраасан: одоо байгаа index.css-ийн загвартай зөрчилдөхгүй
  corePlugins: { preflight: false },
  theme: { extend: {} },
  plugins: [],
};
