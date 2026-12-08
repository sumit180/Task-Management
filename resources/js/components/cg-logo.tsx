import React from 'react';

interface CGLogoProps {
    className?: string;
    size?: number;
}

export default function CGLogo({ className = '', size = 40 }: CGLogoProps) {
    return (
        <svg
            xmlns="http://www.w3.org/2000/svg"
            viewBox="0 0 100 100"
            width={size}
            height={size}
            className={`shrink-0 ${className}`}
        >
            <defs>
                <linearGradient
                    id="cgLogoGrad"
                    x1="0%"
                    y1="0%"
                    x2="100%"
                    y2="100%"
                >
                    <stop offset="0%" stop-color="#3b82f6" />
                    <stop offset="50%" stop-color="#4f46e5" />
                    <stop offset="100%" stop-color="#8b5cf6" />
                </linearGradient>
            </defs>
            <rect width="100" height="100" rx="24" fill="url(#cgLogoGrad)" />
            <text
                x="50%"
                y="54%"
                fontFamily="system-ui, -apple-system, sans-serif"
                fontWeight="900"
                fontSize="42"
                fill="#ffffff"
                textAnchor="middle"
                dominantBaseline="middle"
            >
                CG
            </text>
        </svg>
    );
}
