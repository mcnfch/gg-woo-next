import { type ButtonHTMLAttributes } from "react";

export default function Button(props: ButtonHTMLAttributes<HTMLButtonElement>) {
  const { className = "", ...rest } = props;
  return (
    <button
      {...rest}
      className={`border rounded px-3 py-2 text-sm hover:bg-neutral-50 ${className}`}
    />
  );
}
