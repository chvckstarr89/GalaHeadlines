import BGLogoPath from "@assets/BGLogo_1758234152768.png";

export function BellagalaHeader() {
  return (
    <div className="bg-background border-b border-border/20">
      <div className="max-w-7xl mx-auto px-4 py-8 flex justify-center">
        <img 
          src={BGLogoPath} 
          alt="Bellagala Weddings + Events" 
          className="h-16 md:h-20 lg:h-24 object-contain"
          data-testid="img-bellagala-logo"
        />
      </div>
    </div>
  );
}