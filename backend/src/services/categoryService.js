import Category from "../models/categoryModel.js";
import Product from "../models/productModel.js";

//1.create new category

export const createCategoryService = async ({name,description,offerPercentage=0})=>{
    const cleanName=name?.trim();
    if(!cleanName){
        throw new Error('Category name is required');    
    }

    const offerPct =
      offerPercentage === '' || offerPercentage === undefined || offerPercentage === null
        ? 0
        : Number(offerPercentage);
    if (isNaN(offerPct) || offerPct < 0 || offerPct > 90) {
        throw new Error('Offer percentage must be between 0 and 90');
    }

    // Case-insensitive duplicate check (e.g. 'Watches' and 'watches' should not duplicate)
    const existingCategory=await Category.findOne({
        name:{$regex:new RegExp(`^${cleanName}$`, 'i')},

    })

    if(existingCategory){
        throw new Error(`Category name "${cleanName}" already exists.`)
    }

    const category=await Category.create({
        name:cleanName,
        description:description?.trim() || '',
        offerPercentage: offerPct,
        isDeleted:false,
    })

    return category;

};



//2.search ,pagination,descending sort
export const getCategoriesService=async({page=1,limit=10,search=''})=>{

      const pageNumber = Math.max(1, parseInt(page, 10) || 1);
  const limitNumber = Math.max(1, parseInt(limit, 10) || 10);
  const skip = (pageNumber - 1) * limitNumber;

    // Build search query for backend search
  const query = {};
  if (search && search.trim() !== '') {
    query.name = { $regex: search.trim(), $options: 'i' }; // case-insensitive partial match
  }

      // Fetch with Descending Sort (createdAt: -1 -> newest first)
  const [rawCategories, totalCategories] = await Promise.all([
    Category.find(query)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limitNumber),
    Category.countDocuments(query),
  ]);

  // Count active products in each category
  const categories = await Promise.all(
    rawCategories.map(async (cat) => {
      const productCount = await Product.countDocuments({
        category: cat._id,
        isDeleted: false,
      });

      return {
        ...cat.toObject(),
        productCount,
      };
    })
  );

  const totalPages = Math.ceil(totalCategories / limitNumber) || 1;

  return {
    categories,
    totalCategories,
    totalPages,
    currentPage: pageNumber,
    limit: limitNumber,
  };
};



//3.get single category by id
export const getCategoryByIdService=async (categoryId)=>{
    const category=await Category.findById(categoryId);

    if(!category){
        throw new Error('category not found');
    }

    return category;
    
};


//4.update category 
export const updateCategoryService=async(categoryId,{name,description,offerPercentage})=>{
    const category=await Category.findById(categoryId);
    if(!category){
        throw new Error('category not found');
    }
    const cleanName=name?.trim();
    if(cleanName){

        const duplicate=await Category.findOne({
            _id: { $ne: categoryId },
      name: { $regex: new RegExp(`^${cleanName}$`, 'i') },

        });

        if(duplicate){
            throw new Error(`category name "${cleanName}" already exists`) 
        }

        category.name=cleanName;
    }

    if(description!==undefined){
        category.description=description?.trim() || '';
    }

    if(offerPercentage !== undefined){
        const offerPct =
          offerPercentage === '' || offerPercentage === null
            ? 0
            : Number(offerPercentage);
        if (isNaN(offerPct) || offerPct < 0 || offerPct > 90) {
            throw new Error('Offer percentage must be between 0 and 90');
        }
        category.offerPercentage = offerPct;
    }

    await category.save();

    return category;


};



//5.soft delete/toggle status(list-unlist)
export const toggleCategoryStatusService=async (categoryId)=>{
    const category=await Category.findById(categoryId);
    if(!category){
        throw new Error('Categiry not found')
    }

    category.isDeleted=!category.isDeleted;
    await category.save();


    return{
         category,
    status: category.isDeleted ? 'Unlisted' : 'Listed',
    }
};
