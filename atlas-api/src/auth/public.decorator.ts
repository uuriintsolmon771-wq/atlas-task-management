import { SetMetadata } from '@nestjs/common';

export const IS_PUBLIC_KEY = 'isPublic';
/** JWT шаардахгүй endpoint */
export const Public = () => SetMetadata(IS_PUBLIC_KEY, true);
