/**
 * @file hooks/useReviewCardPinyinInput.ts
 * @description Pinyin input value, Enter/Submit handling and focus for a review card. The
 * input refocuses whenever the review item changes.
 */

import {
  useCallback,
  useEffect,
  useRef,
  useState,
  type KeyboardEvent,
  type RefObject,
} from "react";

export interface UseReviewCardPinyinInputResult {
  localPinyin: string;
  setLocalPinyin: (value: string) => void;
  inputRef: RefObject<HTMLInputElement | null>;
  handleEnter: (event: KeyboardEvent) => void;
  handleSubmit: () => void;
}

export function useReviewCardPinyinInput(
  itemId: string,
  onSubmitPinyin: (pinyin: string) => void,
): UseReviewCardPinyinInputResult {
  const [localPinyin, setLocalPinyin] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  // Auto-focus pinyin input when item changes (new review card)
  useEffect(() => {
    inputRef.current?.focus();
  }, [itemId]);

  const submit = useCallback(() => {
    if (localPinyin.trim()) {
      onSubmitPinyin(localPinyin.trim());
      setLocalPinyin("");
    }
  }, [localPinyin, onSubmitPinyin]);

  const handleEnter = useCallback(
    (event: KeyboardEvent) => {
      if (event.key === "Enter" && localPinyin.trim()) {
        submit();
      }
    },
    [localPinyin, submit],
  );

  return { localPinyin, setLocalPinyin, inputRef, handleEnter, handleSubmit: submit };
}
