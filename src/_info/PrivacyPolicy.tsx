import type { ReactNode } from "react";

const LAST_UPDATED = "December 11, 2026";
const APP_NAME = "Jukeboxd";
const CONTACT_EMAIL = "finley.harrison@me.com";

const list = (items: ReactNode[]) => (
    <ul className="pl-6 space-y-2 text-light-2">
        {items.map((item, i) => (
            // The global reset sets list-style: none on every element, including <li>, so the marker is set here.
            <li key={i} style={{ listStyleType: "disc" }}>{item}</li>
        ))}
    </ul>
);

const sections: { title: string; body: ReactNode }[] = [
    {
        title: "1. Introduction",
        body: (
            <p className="leading-relaxed text-light-2">
                Welcome to {APP_NAME}. We respect your privacy and want to be clear about what we collect and why. This policy explains
                what information {APP_NAME} collects when you use our service to log, rate and review music, how it is used, who it is
                shared with, and how you can delete it.
            </p>
        ),
    },
    {
        title: "2. Information We Collect",
        body: list([
            <><strong>Account details:</strong> your email address, name and username. If you sign up with email, you also choose a password; we never see it, and our sign-in provider stores only a secure hash. If you sign in with Google, we receive your email, name, profile picture and Google ID.</>,
            <><strong>Profile:</strong> your bio, profile photo and favorite albums.</>,
            <><strong>What you do in {APP_NAME}:</strong> the albums and songs you log as listened, your ratings, reviews, comments, likes, playlists, who you follow, who you block, and your notifications.</>,
            <><strong>Reports:</strong> if you report a review, comment or profile, we keep your report, the reported text, and who made it. Reports are private to our moderators.</>,
            <><strong>Support messages:</strong> if you send feedback, we keep your message, your email and username, and the page you were on.</>,
            <><strong>Usage data:</strong> page views and basic device and browser information, collected through Vercel Analytics.</>,
            <><strong>Error reports:</strong> if the app crashes or hits an error, we may receive a report with the error, the page address (without any sign-in codes), and basic device and browser information. We do not include your email, name or IP address.</>,
            <><strong>Browser storage:</strong> small items in your browser that keep you signed in, remember recent searches and speed up music data. We do not use advertising or cross-site tracking cookies.</>,
        ]),
    },
    {
        title: "3. What Other People Can See",
        body: (
            <p className="leading-relaxed text-light-2">
                {APP_NAME} is social. Your username, name, bio, profile photo, favorite albums, reviews, ratings, listens, playlists, and
                the people you follow and who follow you are visible to other users, including visitors who are not signed in. We do not
                display your email address on your profile.
            </p>
        ),
    },
    {
        title: "4. How We Use Your Information",
        body: list([
            "To run your music diary and show your activity, reviews and profile.",
            "To show you other listeners and suggest people to follow.",
            "To answer the feedback and support requests you send us.",
            "To keep the service secure, prevent abuse, and understand how it is used so we can improve it.",
        ]),
    },
    {
        title: "5. Who We Share It With",
        body: (
            <div className="space-y-3 text-light-2 leading-relaxed">
                <p>
                    <strong>We do not sell your personal data, and we do not use it for advertising.</strong> We use these service providers to
                    operate {APP_NAME}:
                </p>
                {list([
                    <><strong>Supabase:</strong> database, sign-in and file storage.</>,
                    <><strong>Vercel:</strong> hosting and analytics.</>,
                    <><strong>Sentry:</strong> error reports, so we can find and fix crashes.</>,
                    <><strong>Google:</strong> only if you choose to sign in with Google.</>,
                    <><strong>Discord:</strong> support messages (your message, username, email and page) are forwarded to a private team channel so we can respond.</>,
                    <><strong>Spotify and Deezer:</strong> music information and short audio previews. We send track and album details such as titles, artists and ISRC codes, not your account information.</>,
                ])}
            </div>
        ),
    },
    {
        title: "6. Keeping and Deleting Your Data",
        body: (
            <div className="space-y-3 text-light-2 leading-relaxed">
                <p>We keep your information while your account is active.</p>
                <p>
                    You can delete your account yourself at any time in <strong>Settings, Delete account</strong>. Deletion is immediate and
                    cannot be undone. It permanently removes your profile, reviews, comments, ratings, listens, likes, follows, notifications,
                    support messages stored in our database, your profile photo, and playlists you created alone. A playlist shared with other
                    creators stays, without you.
                </p>
                <p>
                    Two things are not removed instantly: copies in our hosting provider's backups, which expire on their normal schedule, and
                    support messages already forwarded to our Discord channel. Email us and we will delete those on request.
                </p>
            </div>
        ),
    },
    {
        title: "7. Your Choices",
        body: (
            <p className="leading-relaxed text-light-2">
                You can edit your profile, username and password in the app. You can ask us for a copy of your data, or for a correction, by
                emailing us. If you live somewhere with privacy laws that give you further rights, you can contact us to use them.
            </p>
        ),
    },
    {
        title: "8. Children",
        body: (
            <p className="leading-relaxed text-light-2">
                {APP_NAME} is not meant for children under 13, and we do not knowingly collect their information. If you believe a child has
                created an account, contact us and we will remove it.
            </p>
        ),
    },
    {
        title: "9. Changes to This Policy",
        body: (
            <p className="leading-relaxed text-light-2">
                If we change this policy we will update the date at the top. If a change is significant, we will tell you in the app.
            </p>
        ),
    },
];

const PrivacyPolicy = () => {
    return (
        <div className="max-w-4xl mx-auto px-6 py-12 text-light-1 bg-dark-1 min-h-screen">
            <h1 className="text-4xl font-bold mb-4">{APP_NAME} Privacy Policy</h1>
            <p className="text-accent-400 mb-8">Last Updated: {LAST_UPDATED}</p>

            {sections.map((section, i) => (
                <section key={section.title} className={`mb-8 ${i > 0 ? "border-t border-white/10 pt-6" : ""}`}>
                    <h2 className="text-2xl font-semibold mb-3">{section.title}</h2>
                    {section.body}
                </section>
            ))}

            <section className="mb-12 border-t border-white/10 pt-6 text-center">
                <h2 className="text-2xl font-semibold mb-3">Contact Us</h2>
                <p className="text-light-2">If you have any questions about this Privacy Policy, please contact us at:</p>
                <a href={`mailto:${CONTACT_EMAIL}`} className="text-accent-400 font-medium hover:underline">
                    {CONTACT_EMAIL}
                </a>
            </section>
        </div>
    );
};

export default PrivacyPolicy;
