import React from "react";

const SIZE_CLASS = {
  sm: "avatar-sm",
  md: "avatar-md",
  lg: "avatar-lg",
  xl: "avatar-xl",
};
const BORDER_SIZE = { sm: "2px", md: "2px", lg: "3px", xl: "4px" };

export default function Avatar({ user, size = "md", className = "" }) {
  const cls = `avatar ${SIZE_CLASS[size] || "avatar-md"} ${className}`.trim();
  if (user?.profilePicture) {
    return (
      <img
        src={user.profilePicture}
        alt={user.displayName || ""}
        className={cls}
      />
    );
  }
  return (
    <div className={cls}>{user?.displayName?.[0]?.toUpperCase() || "?"}</div>
  );
}
