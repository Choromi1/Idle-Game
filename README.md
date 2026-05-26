# 달토끼 방치단

GitHub Pages에 그대로 올릴 수 있는 순수 HTML/CSS/JS 방치형 RPG 프로토타입입니다.

## 핵심 기능

- 자동 전투
- 수동 공격
- 3종 액티브 스킬
- 스킬 자동 사용
- 스테이지 진행과 10스테이지마다 보스
- 골드 성장 업그레이드
- 월석 장비 소환
- 장비 등급/레벨 시스템
- 임무 보상
- localStorage 자동 저장
- 오프라인 보상
- 세이브 내보내기/가져오기

## 실행 방법

로컬에서는 `index.html`을 브라우저로 열면 됩니다.

GitHub Pages 배포:

1. 새 GitHub 저장소 생성
2. 이 폴더의 `index.html`, `style.css`, `game.js`, `README.md` 업로드
3. Repository `Settings` → `Pages`
4. Branch를 `main`, 폴더를 `/root`로 선택
5. 배포 URL 접속

## 수정하기 좋은 곳

- `game.js`
  - `growthUpgrades`: 성장 업그레이드
  - `skillMeta`: 스킬 목록
  - `zones`: 구역/일반 몬스터
  - `bosses`: 보스 목록
  - `grades`: 장비 등급 확률
  - `rewardFor()`: 보상 공식
  - `createEnemy()`: 몬스터 HP/공격력 공식

## 참고

특정 상용 게임의 리소스, 캐릭터, 이름을 사용하지 않고 “자동전투 방치 RPG” 감각만 참고한 오리지널 프로토타입입니다.
