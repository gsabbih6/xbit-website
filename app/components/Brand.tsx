import Image from 'next/image';
import Link from 'next/link';

export default function Brand() {
  return (
    <Link href="/" className="inline-flex shrink-0 items-center gap-3 font-display text-xl tracking-tight sm:text-[1.4rem]">
      <Image src="/icon.svg" alt="" width={36} height={36} className="size-8 sm:size-9" />
      <span className="text-brand-light"><strong className="font-bold">Xbit</strong> Innovations</span>
    </Link>
  );
}
