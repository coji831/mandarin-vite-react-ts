/**
 * @file apps/backend/src/types/multer.d.ts
 * @description Minimal ambient declaration for the one multer API the Nest
 * FileInterceptor storage option uses (`@types/multer` is not installed;
 * `@nestjs/platform-express` ships multer as a runtime dependency).
 */
declare module "multer" {
  const multer: {
    memoryStorage: () => unknown;
  };
  export default multer;
}
