using BasarStajApp.DTOs;
using BasarStajApp.Models;
using BasarStajApp.Interfaces;
using BasarStajApp.Responses;
using NetTopologySuite.IO;

namespace BasarStajApp.Services
{
    public class EFObjectService : IObjectService
    {
        private readonly IUnitOfWork _unitOfWork;
        private readonly WKTReader _wktReader;
        private readonly WKTWriter _wktWriter;

        public EFObjectService(IUnitOfWork unitOfWork)
        {
            _unitOfWork = unitOfWork;
            _wktReader = new WKTReader();
            _wktWriter = new WKTWriter();
        }

        public ApiResponse<List<ObjectReadDto>> GetAll()
        {
            try
            {
                var entities = _unitOfWork.Repository<ObjectEntity>().GetAllAsync().Result;
                var dtos = entities.Select(MapToReadDto).ToList();
                
                return new ApiResponse<List<ObjectReadDto>>
                {
                    Success = true,
                    Data = dtos,
                    Message = "Nesneler başarıyla getirildi"
                };
            }
            catch (Exception ex)
            {
                return new ApiResponse<List<ObjectReadDto>>
                {
                    Success = false,
                    Message = $"Error retrieving objects: {ex.Message}"
                };
            }
        }

        public ApiResponse<ObjectReadDto> GetById(int id)
        {
            try
            {
                var entity = _unitOfWork.Repository<ObjectEntity>().GetByIdAsync(id).Result;
                if (entity == null)
                {
                    return new ApiResponse<ObjectReadDto>
                    {
                        Success = false,
                        Message = "Nesne bulunamadı"
                    };
                }
                
                return new ApiResponse<ObjectReadDto>
                {
                    Success = true,
                    Data = MapToReadDto(entity),
                    Message = "Nesne başarıyla getirildi"
                };
            }
            catch (Exception ex)
            {
                return new ApiResponse<ObjectReadDto>
                {
                    Success = false,
                    Message = $"Nesne getirilirken hata oluştu: {ex.Message}"
                };
            }
        }

        public ApiResponse<ObjectReadDto> Add(ObjectCreateDto dto)
        {
            try
            {
                var entity = new ObjectEntity
                {
                    Name = dto.Name.Trim(),
                    Geometry = dto.Geometry
                };

                _unitOfWork.Repository<ObjectEntity>().AddAsync(entity);
                _unitOfWork.SaveChangesAsync().Wait();
                
                return new ApiResponse<ObjectReadDto>
                {
                    Success = true,
                    Data = MapToReadDto(entity),
                    Message = "Nesne başarıyla oluşturuldu"
                };
            }
            catch (Exception ex)
            {
                return new ApiResponse<ObjectReadDto>
                {
                    Success = false,
                    Message = $"Nesne oluşturulurken hata oluştu: {ex.Message}"
                };
            }
        }

        public ApiResponse<List<ObjectReadDto>> AddRange(List<ObjectCreateDto> dtos)
        {
            try
            {
                var entities = dtos.Select(dto => new ObjectEntity
                {
                    Name = dto.Name.Trim(),
                    Geometry = dto.Geometry
                }).ToList();

                _unitOfWork.Repository<ObjectEntity>().AddRangeAsync(entities);
                _unitOfWork.SaveChangesAsync().Wait();
                
                var createdDtos = entities.Select(MapToReadDto).ToList();
                
                return new ApiResponse<List<ObjectReadDto>>
                {
                    Success = true,
                    Data = createdDtos,
                    Message = "Nesneler başarıyla oluşturuldu"
                };
            }
            catch (Exception ex)
            {
                return new ApiResponse<List<ObjectReadDto>>
                {
                    Success = false,
                    Message = $"Nesneler oluşturulurken hata oluştu: {ex.Message}"
                };
            }
        }

        public ApiResponse<ObjectReadDto> Update(int id, ObjectUpdateDto dto)
        {
            try
            {
                var entity = _unitOfWork.Repository<ObjectEntity>().GetByIdAsync(id).Result;
                if (entity == null)
                {
                                    return new ApiResponse<ObjectReadDto>
                {
                    Success = false,
                    Message = "Nesne bulunamadı"
                };
                }

                entity.Name = dto.Name.Trim();
                entity.Geometry = dto.Geometry;

                _unitOfWork.Repository<ObjectEntity>().UpdateAsync(entity);
                _unitOfWork.SaveChangesAsync().Wait();
                
                return new ApiResponse<ObjectReadDto>
                {
                    Success = true,
                    Data = MapToReadDto(entity),
                    Message = "Nesne başarıyla güncellendi"
                };
            }
            catch (Exception ex)
            {
                return new ApiResponse<ObjectReadDto>
                {
                    Success = false,
                    Message = $"Nesne güncellenirken hata oluştu: {ex.Message}"
                };
            }
        }

        public ApiResponse<bool> Delete(int id)
        {
            try
            {
                var success = _unitOfWork.Repository<ObjectEntity>().DeleteAsync(id).Result;
                if (success)
                {
                    _unitOfWork.SaveChangesAsync().Wait();
                }
                
                return new ApiResponse<bool>
                {
                    Success = success,
                    Data = success,
                    Message = success ? "Nesne başarıyla silindi" : "Nesne bulunamadı"
                };
            }
            catch (Exception ex)
            {
                return new ApiResponse<bool>
                {
                    Success = false,
                    Message = $"Nesne silinirken hata oluştu: {ex.Message}"
                };
            }
        }

        private static ObjectReadDto MapToReadDto(ObjectEntity entity)
        {
            var dto = new ObjectReadDto
            {
                Id = entity.Id,
                Name = entity.Name
            };
            dto.SetGeometry(entity.Geometry);
            return dto;
        }
    }
}


