/** @type {import('tailwindcss').Config} */
export default {
    content: [
        "./index.html",
        "./src/**/*.{js,ts,jsx,tsx}",
    ],
    theme: {
        extend: {
            colors: {
                primary: "#2563eb", // LeetCode Blue
                secondary: "#3b82f6", // Lighter Blue
                background: "#f8fafc", // Very light gray/blueish white (Not harsh white)
                surface: "#ffffff", // Pure white for cards
                text: "#0f172a", // Dark slate for text (easier to read than black)
                muted: "#64748b", // Gray for secondary text
            }
        },
    },
    plugins: [],
}