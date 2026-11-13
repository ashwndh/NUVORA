import User from '../models/userModel.js'

//1.list the sll users

export const getAllUsers=async(req,res,next)=>{
    try{
        //gets the query parameters
        const page=parseInt(req.query.page) || 1;
        const limit=parseInt(req.query.limit) || 10;
        const search =req.query.search?req.query.search.trim():'';


        //makes search query
        const query={
            role:'user',
        };



        if(search){
            query.$or=[
        { name: { $regex: search, $options: 'i' } },
        { email: { $regex: search, $options: 'i' } },
        { phone: { $regex: search, $options: 'i' } },
            ]
        }

        //find total users
        const totalUsers=await User.countDocuments(query);


        //getting users from DB
        const users=await User.find(query)
        .select('-password')
        .sort({createdAt:-1})
        .skip((page-1)*limit)
        .limit(limit)

        res.status(200).json({
            success:true,
            users,
            pagination:{
                totalUsers,
                currentPage:page,
                totalPages:Math.ceil(totalUsers/limit),
                limit,
            },
        });

    }catch(error){
        next(error)
    }
};


//2.block / unblock the user
export const toggleBlockUser=async(req,res,next)=>{
    try{
        const{id}=req.params;
        const user=await User.findById(id);

        if(!user){
            res.status(404);
            throw new Error('user not found')
        }

        //dont allow to block admin account
        if(user.role==='admin'){
            res.status(400);
            throw new Error('can not block admin')
        }

        //change current block status
        user.isBlocked=!user.isBlocked;
        await user.save();

        res.status(200).json({
            success:true,
            message:user.isBlocked?`${user.name} successfully blocked`:`${user.name} successfully unblocked`,
            isBlocked:user.isBlocked,
        })

    }catch(error){
        next(error)
    }
}
