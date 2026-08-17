import React from 'react';

interface IconLogoProps {
    className?: string;
    size?: number;
}

export const IconLogo: React.FC<IconLogoProps> = ({ className = '', size = 36 }) => {
    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 100 100"
            width={size}
            height={size}
            className={`select-none ${className}`}
        >
            <defs>
                <linearGradient id="icon-blue-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#00A8E8" />
                    <stop offset="100%" stopColor="#003459" />
                </linearGradient>
                <linearGradient id="icon-drop-grad" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#38BDF8" />
                    <stop offset="100%" stopColor="#0284C7" />
                </linearGradient>
                <linearGradient id="icon-leaf-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#52B788" />
                    <stop offset="100%" stopColor="#1B4332" />
                </linearGradient>
            </defs>

            {/* Outer Flame/Droplet Contour */}
            <path
                d="M50,8 C50,8 20,40 20,62 C20,77 33,88 50,88 C67,88 80,77 80,62 C80,40 50,8 50,8 Z"
                fill="none"
                stroke="url(#icon-blue-grad)"
                strokeWidth="5"
                strokeLinecap="round"
            />

            {/* Inner Water Droplet */}
            <path
                d="M50,30 C50,30 36,50 36,63 C36,71 42,77 50,77 C58,77 64,71 64,63 C64,50 50,30 50,30 Z"
                fill="url(#icon-drop-grad)"
            />

            {/* Droplet Highlight */}
            <ellipse cx="44" cy="54" rx="2.5" ry="6" fill="#FFFFFF" opacity="0.7" transform="rotate(-20 44 54)" />

            {/* Splash Accents */}
            <circle cx="75" cy="38" r="3.5" fill="url(#icon-blue-grad)" />
            <circle cx="83" cy="50" r="2.5" fill="url(#icon-blue-grad)" />

            {/* Wave Swoosh */}
            <path
                d="M12,84 Q50,97 82,84 C88,81 92,86 88,91 C84,95 78,92 80,88"
                fill="none"
                stroke="url(#icon-blue-grad)"
                strokeWidth="4"
                strokeLinecap="round"
            />

            {/* Green Leaf Accent */}
            <path
                d="M86,84 C92,76 98,74 100,76 C99,82 94,88 88,88 Z"
                fill="url(#icon-leaf-grad)"
            />
        </svg>
    );
};
