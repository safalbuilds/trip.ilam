interface Props {
  name: string;
  src?: string;
  className?: string;
}

const initials = (name: string) =>
  name
    .split(" ")
    .map((n) => n[0])
    .join("")
    .toUpperCase()
    .slice(0, 2);

export const Avatar = ({ name, src, className = "size-9" }: Props) => {
  if (src) {
    return (
      <img
        src={src}
        alt={name}
        className={`${className} shrink-0 rounded-full object-cover`}
      />
    );
  }

  return (
    <span
      className={`${className} grid shrink-0 place-items-center rounded-full bg-pine text-sm font-medium text-white`}
    >
      {initials(name)}
    </span>
  );
};