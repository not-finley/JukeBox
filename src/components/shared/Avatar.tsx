import { useEffect, useState, type ImgHTMLAttributes } from "react";

export const AVATAR_PLACEHOLDER = "/assets/icons/profile-placeholder.svg";

type AvatarProps = Omit<ImgHTMLAttributes<HTMLImageElement>, "src" | "onError"> & { src?: string | null };

// A profile picture that falls back to the placeholder when the photo is missing or fails to load,
// and tries the new photo again when src changes (a stale failure must not stick).
const Avatar = ({ src, alt = "", className, ...rest }: AvatarProps) => {
    const [failed, setFailed] = useState(false);

    useEffect(() => {
        setFailed(false);
    }, [src]);

    return (
        <img
            loading="lazy"
            decoding="async"
            {...rest}
            alt={alt}
            src={failed || !src ? AVATAR_PLACEHOLDER : src}
            className={className}
            onError={() => setFailed(true)}
        />
    );
};

export default Avatar;
