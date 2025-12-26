// app/myprompt/layout.jsx - SEO noindex for my prompts dashboard
export const metadata = {
    title: 'My Prompts',
    robots: {
        index: false,
        follow: false,
    },
};

export default function MyPromptLayout({ children }) {
    return children;
}
