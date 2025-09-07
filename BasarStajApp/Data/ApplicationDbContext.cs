using Microsoft.EntityFrameworkCore;
using BasarStajApp.Models;

namespace BasarStajApp.Data
{
    public class ApplicationDbContext : DbContext
    {
        public ApplicationDbContext(DbContextOptions<ApplicationDbContext> options) : base(options)
        {
        }

        public DbSet<ObjectEntity> Objects { get; set; }

        protected override void OnModelCreating(ModelBuilder modelBuilder)
        {
            base.OnModelCreating(modelBuilder);

            modelBuilder.Entity<ObjectEntity>(entity =>
            {
                entity.ToTable("objects");
                
                entity.HasKey(e => e.Id);
                entity.Property(e => e.Id).HasColumnName("id");
                
                entity.Property(e => e.Name).IsRequired().HasMaxLength(100).HasColumnName("name");
                entity.Property(e => e.Geometry).IsRequired().HasColumnName("wkt");
                
                entity.Property(e => e.Geometry)
                    .HasColumnType("geometry");
            });
        }
    }
}




