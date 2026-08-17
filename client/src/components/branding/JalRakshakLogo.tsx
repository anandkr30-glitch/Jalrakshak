import React from 'react';

interface LogoProps {
    className?: string;
    width?: number | string;
    height?: number | string;
    animated?: boolean;
    variant?: 'light-bg' | 'dark-bg' | 'auto';
}

export const JalRakshakLogo: React.FC<LogoProps> = ({
    className = '',
    width = 380,
    height = 140,
    animated = false,
    variant = 'auto'
}) => {
    // Determine text color based on variant
    const wordmarkFill = variant === 'dark-bg'
        ? '#FFFFFF'
        : variant === 'light-bg'
        ? '#0B2545'
        : undefined; // 'auto' uses CSS class

    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 620 240"
            width={width}
            height={height}
            className={`select-none ${animated ? 'jal-logo-animated' : ''} ${className}`}
        >
            <defs>
                {/* Blue Gradient for Droplets & Wave */}
                <linearGradient id="jal-blue-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#00A8E8" />
                    <stop offset="50%" stopColor="#0077B6" />
                    <stop offset="100%" stopColor="#003459" />
                </linearGradient>

                {/* Light Cyan to Deep Blue Droplet Gradient */}
                <linearGradient id="jal-droplet-grad" x1="0%" y1="0%" x2="0%" y2="100%">
                    <stop offset="0%" stopColor="#38BDF8" />
                    <stop offset="100%" stopColor="#0284C7" />
                </linearGradient>

                {/* Leaf Green Gradient */}
                <linearGradient id="jal-leaf-grad" x1="0%" y1="0%" x2="100%" y2="100%">
                    <stop offset="0%" stopColor="#52B788" />
                    <stop offset="100%" stopColor="#1B4332" />
                </linearGradient>

                {/* Soft Drop Shadow for Depth */}
                <filter id="jal-shadow" x="-10%" y="-10%" width="120%" height="120%">
                    <feDropShadow dx="0" dy="2" stdDeviation="3" floodOpacity="0.25" />
                </filter>
                
                {/* High Contrast Text Glow Filter for Dark Backgrounds */}
                <filter id="jal-text-glow" x="-20%" y="-20%" width="140%" height="140%">
                    <feDropShadow dx="0" dy="2" stdDeviation="4" floodColor="#00A8E8" floodOpacity="0.4" />
                </filter>
            </defs>

            {/* --- GROUP 1: WATER DROPLET & SPLASH ACCENTS ABOVE 'J' --- */}
            <g id="group-droplet" className={animated ? 'animate-droplet-reveal' : ''}>
                {/* Outer Flame/Droplet Silhouette */}
                <path
                    id="path-droplet-outer"
                    d="M175,18 C175,18 135,65 135,95 C135,116 153,133 175,133 C197,133 215,116 215,95 C215,65 175,18 175,18 Z"
                    fill="none"
                    stroke="url(#jal-blue-grad)"
                    strokeWidth="6"
                    strokeLinecap="round"
                    strokeLinejoin="round"
                />

                {/* Inner Water Droplet */}
                <path
                    id="path-droplet-inner"
                    d="M175,48 C175,48 153,78 153,97 C153,109 163,119 175,119 C187,119 197,109 197,97 C197,78 175,48 175,48 Z"
                    fill="url(#jal-droplet-grad)"
                    filter="url(#jal-shadow)"
                />

                {/* Droplet Highlight Glint */}
                <ellipse cx="167" cy="85" rx="3.5" ry="9" fill="#FFFFFF" opacity="0.8" transform="rotate(-22 167 85)" />

                {/* Splash Accent 1 (Upper Small Droplet) */}
                <circle cx="228" cy="46" r="5.5" fill="url(#jal-blue-grad)" />

                {/* Splash Accent 2 (Lower Splash Arc) */}
                <circle cx="238" cy="66" r="4" fill="url(#jal-blue-grad)" />
            </g>

            {/* --- GROUP 2: CALLIGRAPHIC WORDMARK "Jal Rakshak" --- */}
            <g id="group-wordmark" className={animated ? 'animate-wordmark-draw' : ''}>
                {/* High Contrast Brush Calligraphy Text "Jal Rakshak" */}
                <text
                    x="50"
                    y="155"
                    fontFamily="'Great Vibes', 'Caveat', 'Brush Script MT', cursive, sans-serif"
                    fontSize="98"
                    fontWeight="bold"
                    fill={wordmarkFill || 'currentColor'}
                    letterSpacing="1"
                    filter={variant === 'dark-bg' ? 'url(#jal-text-glow)' : 'url(#jal-shadow)'}
                    className={variant === 'auto' ? 'fill-[#0B2545] dark:fill-white' : ''}
                >
                    Jal Rakshak
                </text>
            </g>

            {/* --- GROUP 3: WAVE SWOOSH & SPIRAL CURL --- */}
            <g id="group-wave" className={animated ? 'animate-wave-draw' : ''}>
                {/* Dynamic Blue Gradient Brush Wave */}
                <path
                    id="path-wave-swoosh"
                    d="M 95,190 C 180,155 280,212 430,195 C 475,188 505,168 522,152 C 530,144 538,148 534,158 C 526,174 505,188 488,192 C 472,195 464,188 467,178 C 470,170 478,168 482,174"
                    fill="none"
                    stroke="url(#jal-blue-grad)"
                    strokeWidth="9"
                    strokeLinecap="round"
                />
                <path
                    d="M 115,196 C 195,168 290,216 435,200 C 470,195 498,176 515,163"
                    fill="none"
                    stroke="#00A8E8"
                    strokeWidth="3"
                    opacity="0.85"
                />
            </g>

            {/* --- GROUP 4: GREEN LEAF SPRIG EMERGING FROM SPIRAL --- */}
            <g id="group-leaf" className={animated ? 'animate-leaf-reveal' : ''}>
                {/* Main Leaf Body */}
                <path
                    id="path-leaf-main"
                    d="M 524,152 C 542,130 575,122 588,125 C 585,142 570,168 545,172 C 532,174 524,165 524,152 Z"
                    fill="url(#jal-leaf-grad)"
                    filter="url(#jal-shadow)"
                />
                {/* Secondary Small Leaf */}
                <path
                    id="path-leaf-small"
                    d="M 508,162 C 520,148 540,144 548,146 C 546,158 535,172 520,174 C 512,175 508,168 508,162 Z"
                    fill="url(#jal-leaf-grad)"
                    opacity="0.95"
                />
                {/* Leaf Central Vein */}
                <path
                    d="M 524,152 Q 555,142 588,125"
                    fill="none"
                    stroke="#B7E4C7"
                    strokeWidth="1.5"
                    strokeLinecap="round"
                />
            </g>
        </svg>
    );
};
