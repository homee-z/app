import { Avatar, type AvatarSize } from "./Avatar";

type AvatarGroupProps = {
    members: { id: string; firstName: string }[];
    max?: number;
    size?: AvatarSize;
    currentUserId?: string; 
};

export function AvatarGroup({ members, max = 5, currentUserId, size }: AvatarGroupProps) {
    const visible = members.slice(0, max);
    const hidden = members.length - max; // combien de membres ne sont pas affichés

    return (
        <div
        role="group"
        aria-label={`${members.length} membres`}
        className="inline-flex -space-x-2"
        >
        {visible.map((member) => (
            <Avatar key={member.id} firstName={member.firstName} size={size} isMe={member.id === currentUserId} stacked />   
        ))}

        { hidden > 0 && <Avatar variant="overflow" count={hidden} size={size} stacked />} 
        </div>
    );
}