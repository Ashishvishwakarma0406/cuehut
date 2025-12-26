// app/create-prompt/layout.jsx - SEO noindex for create prompt pages
export const metadata = {
    title: 'Create Prompt',
    robots: {
        index: false,
        follow: false,
    },
};

export default function CreatePromptLayout({ children }) {
    return children;
}
