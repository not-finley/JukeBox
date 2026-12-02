interface LogoProps {
    className?: string;
    width?: number;
    height?: number;
    alt?: string;
}

// The logo's lettering is white, which would vanish on a light page, so there is a dark twin shown in light mode.
const Logo = ({ className = "", width, height, alt = "JukeBoxd" }: LogoProps) => (
    <>
        <img
            src="/assets/images/JBlogoSimple.svg"
            alt={alt}
            width={width}
            height={height}
            className={`${className} hidden dark:block`.trim()}
        />
        <img
            src="/assets/images/JBlogoSimple-dark.svg"
            alt=""
            aria-hidden="true"
            width={width}
            height={height}
            className={`${className} dark:hidden`.trim()}
        />
    </>
);

export default Logo;
