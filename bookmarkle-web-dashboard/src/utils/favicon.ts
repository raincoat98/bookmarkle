// URL에서 도메인 추출
export const getDomainFromUrl = (url: string): string => {
  try {
    const urlObj = new URL(url);
    return urlObj.hostname;
  } catch {
    return "";
  }
};

// URL이 이미지 URL인지 확인
export const isImageUrl = (url: string): boolean => {
  const imageExtensions = [
    ".png",
    ".jpg",
    ".jpeg",
    ".gif",
    ".svg",
    ".ico",
    ".webp",
  ];
  const lowerUrl = url.toLowerCase();

  // 이미지 확장자로 끝나는지 확인
  if (imageExtensions.some((ext) => lowerUrl.endsWith(ext))) {
    return true;
  }

  // 이미지 관련 경로 패턴 확인
  const imagePatterns = [
    "/favicon",
    "/icon",
    "/logo",
    "/image",
    "/img",
    "gstatic.com/mobilesdk",
    "firebase_28dp.png",
  ];

  return imagePatterns.some((pattern) => lowerUrl.includes(pattern));
};

// 파비콘 URL 생성 (Google 파비콘 서비스 또는 직접 이미지 URL)
export const getFaviconUrl = (url: string): string => {
  // URL이 이미 이미지 URL인지 확인
  if (isImageUrl(url)) {
    return url;
  }

  const domain = getDomainFromUrl(url);
  if (!domain) return "";

  return `https://www.google.com/s2/favicons?domain=${encodeURIComponent(domain)}&sz=32`;
};

// 저장된 파비콘이 실패할 때 순서대로 시도할 후보 URL 목록
export const getFaviconCandidates = (url: string, savedFavicon?: string): string[] => {
  const candidates: string[] = [];
  const add = (value?: string) => {
    const trimmed = value?.trim();
    if (trimmed && !candidates.includes(trimmed)) candidates.push(trimmed);
  };
  add(savedFavicon);
  const google = getFaviconUrl(url);
  add(google);
  const domain = getDomainFromUrl(url);
  if (domain) {
    add(`https://icon.horse/icon/${encodeURIComponent(domain)}`);
  }
  return candidates;
};

// 파비콘 URL 검증
export const validateFaviconUrl = async (url: string): Promise<string> => {
  try {
    const response = await fetch(url, { method: "HEAD" });
    if (response.ok) {
      return url;
    }
  } catch (error) {
    console.error("파비콘 URL 검증 실패:", error);
  }

  // 기본 파비콘 URL 반환
  return getFaviconUrl(url);
};

// 파비콘 재가져오기 (안정적인 방법)
export const refreshFavicon = async (url: string): Promise<string> => {
  try {
    // URL이 이미 이미지 URL인지 확인
    if (isImageUrl(url)) {
      const status = await checkFaviconStatus(url);
      if (status.valid) {
        return url;
      }
    }

    // Google 파비콘 서비스를 우선적으로 사용 (가장 안정적)
    const googleFavicon = getFaviconUrl(url);

    // 파비콘 유효성 검사
    const status = await checkFaviconStatus(googleFavicon);
    if (status.valid) {
      return googleFavicon;
    }

    // Google 파비콘이 실패하면 다른 서비스 시도
    const domain = getDomainFromUrl(url);
    if (domain) {
      const alternativeServices = [
        `https://favicon.ico/${domain}`,
        `https://icon.horse/icon/${domain}`,
      ];

      for (const serviceUrl of alternativeServices) {
        try {
          const status = await checkFaviconStatus(serviceUrl);
          if (status.valid) {
            return serviceUrl;
          }
        } catch (error) {
          console.warn("대체 파비콘 서비스 실패:", serviceUrl, error);
        }
      }
    }

    // 모든 서비스가 실패하면 기본 Google 파비콘 반환
    return googleFavicon;
  } catch (error) {
    console.error("파비콘 재가져오기 실패:", error);
    // 최종적으로 기본 파비콘 URL 반환
    return getFaviconUrl(url);
  }
};

// 파비콘 미리보기 URL 생성
export const getFaviconPreviewUrl = (url: string): string => {
  const domain = getDomainFromUrl(url);
  if (!domain) return "";

  // 더 큰 크기로 미리보기
  return `https://www.google.com/s2/favicons?domain=${domain}&sz=64`;
};

// 파비콘 상태 확인 (타임아웃 포함)
export const checkFaviconStatus = async (
  faviconUrl: string
): Promise<{ valid: boolean; error?: string }> => {
  try {
    // 타임아웃 설정 (3초로 단축)
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), 3000);

    await fetch(faviconUrl, {
      method: "HEAD",
      signal: controller.signal,
      mode: "no-cors", // CORS 정책 우회
    });

    clearTimeout(timeoutId);

    // no-cors 모드에서는 응답이 있다면 유효하다고 간주
    // 또는 네트워크 오류가 없으면 유효하다고 간주
    return { valid: true };
  } catch (error) {
    // 네트워크 오류나 타임아웃의 경우
    console.warn("파비콘 상태 확인 실패:", faviconUrl, error);
    return {
      valid: false,
      error: error instanceof Error ? error.message : "Unknown error",
    };
  }
};
