export function errorMsg(lng: 'Ar' | 'En', errorID: string) {
	if (lng === 'Ar') {
		return `❌ **${errorID ? `\`[${errorID}]\` ` : ''}| حدث خطأ ما، يرجى المحاولة مرة أخرى.**`;
	}
	return `❌ **${errorID ? `\`[${errorID}]\` ` : ''}| Something went wrong, please try again.**`;
}
