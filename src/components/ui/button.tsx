import { Slot } from '@radix-ui/react-slot';
import { cva, type VariantProps } from 'class-variance-authority';
import { clsx } from 'clsx';
import { twMerge } from 'tailwind-merge';
import type { ComponentProps } from 'react';

const variants = cva('button', { variants: { variant: { primary: 'button-primary', quiet: 'button-quiet', outline: 'button-outline' } }, defaultVariants: { variant: 'outline' } });

export function Button({ asChild, variant, className, ...props }: ComponentProps<'button'> & VariantProps<typeof variants> & { asChild?: boolean }) {
  const Component = asChild ? Slot : 'button';
  return <Component className={twMerge(clsx(variants({ variant }), className))} {...props} />;
}
