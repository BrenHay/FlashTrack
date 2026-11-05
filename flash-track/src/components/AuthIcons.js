function Icon({ size = 20, strokeWidth = 1.8, children, ...rest })
{
    return (
        <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor"
            strokeWidth={strokeWidth} strokeLinecap="round" strokeLinejoin="round" aria-hidden="true" {...rest}>
            {children}
        </svg>
    )
}

export const MailIcon = (p) => <Icon {...p}><rect x="3" y="5" width="18" height="14" rx="2"/><path d="M3 7l9 6 9-6"/></Icon>
export const LockIcon = (p) => <Icon {...p}><rect x="5" y="11" width="14" height="9" rx="2"/><path d="M8 11V8a4 4 0 0 1 8 0v3"/></Icon>
export const KeyIcon = (p) => <Icon {...p}><circle cx="8" cy="15" r="4"/><path d="M10.8 12.2L20 3"/><path d="M16 7l3 3"/></Icon>
export const BackIcon = (p) => <Icon strokeWidth={2} {...p}><path d="M15 18l-6-6 6-6"/></Icon>
export const ShieldIcon = (p) => <Icon size={14} strokeWidth={2} {...p}><path d="M12 3l7 3v6c0 4.5-3 7.5-7 9-4-1.5-7-4.5-7-9V6l7-3z"/></Icon>
export const CheckIcon = (p) => <Icon size={16} strokeWidth={2.4} {...p}><path d="M5 12l5 5 9-10"/></Icon>
export const UserIcon = (p) => <Icon {...p}><circle cx="12" cy="8" r="4"/><path d="M4 21c0-4 3.6-7 8-7s8 3 8 7"/></Icon>
export const SignOutIcon = (p) => <Icon {...p}><path d="M15 4h3a2 2 0 0 1 2 2v12a2 2 0 0 1-2 2h-3"/><path d="M10 17l-5-5 5-5"/><path d="M5 12h11"/></Icon>
export const CircleIcon = (p) => <Icon size={16} strokeWidth={2} {...p}><circle cx="12" cy="12" r="7"/></Icon>

export function Brand()
{
    return (
        <div className="auth-brand">
            <span className="auth-brand-mark">
                <Icon size={18} strokeWidth={2.2}><path d="M3 12h4l2-5 4 10 2-5h6"/></Icon>
            </span>
            FlashTrack
        </div>
    )
}
