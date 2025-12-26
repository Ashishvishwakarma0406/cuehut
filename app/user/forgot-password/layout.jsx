// app/user/forgot-password/layout.jsx - SEO noindex for forgot password page
export const metadata = {
    title: 'Reset Password',
    robots: {
        index: false,
        follow: false,
    },
};

export default function ForgotPasswordLayout({ children }) {
    return children;
}
