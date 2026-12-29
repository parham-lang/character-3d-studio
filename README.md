# استودیو کارکتر سه‌بعدی (3D Character Studio)

یک نمایشگر تعاملی سه‌بعدی ساخته شده با **Three.js** که سه مدل واقعی `GLB` را به‌صورت محلی بارگذاری و در صحنه حرکت می‌دهد.

## مدل‌ها
- **ربات** (`public/models/RobotExpressive.glb`) — مخزن رسمی Three.js، دارای ۱۴ انیمیشن و ۳ حالت چهره.
- **روباه** (`public/models/Fox.glb`) — نمونه رسمی Khronos glTF، دارای ۳ انیمیشن (`Survey`، `Walk`، `Run`).
- **اسب** (`public/models/Horse.glb`) — مخزن رسمی Three.js، دارای انیمیشن چهارنعل (`morph-target`).

## دیپلوی روی GitHub Pages
فایل [`.github/workflows/deploy-pages.yml`](./.github/workflows/deploy-pages.yml) پوشه `./public` را به‌صورت خودکار پس از هر push روی شاخه `main` روی **GitHub Pages** منتشر می‌کند (در تنظیمات مخزن، `Settings > Pages > Source` را روی **GitHub Actions** قرار دهید).
