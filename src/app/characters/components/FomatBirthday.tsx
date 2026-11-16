// 誕生日フォーマット
export const formatBirthday = (val: string) => {
    if (!val) return '';
    const cleaned = val.replace(/\D/g, '');
    if (cleaned.length === 4) {
        const month = parseInt(cleaned.slice(0, 2), 10);
        const day = parseInt(cleaned.slice(2, 4), 10);
        if (month >= 1 && month <= 12 && day >= 1 && day <= 31) {
            return `${month}月${day}日`;
        }
    }
    return val;
};